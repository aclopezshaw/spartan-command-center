import "server-only";

import { isFullPage } from "@notionhq/client";
import { getAcademicQuarterOverview } from "@/lib/notion";
import { getNotionClient, getRequiredNotionId } from "@/lib/notion-client";
import { collectNotionPages } from "@/lib/notion-pagination";

function courseCodeKey(code: string) {
    return code.trim().toUpperCase().replace(/^([A-Z]{2,4})\s*(\d{4})$/, "$1 $2");
}

async function getCalculatedCurrentGrade(courseId: string) {
    const page = await getNotionClient().pages.retrieve({ page_id: courseId });
    if (!isFullPage(page)) return null;

    const property = page.properties["Calculated Grade %"];
    if (property?.type !== "formula") return null;

    const result = property.formula;
    if (result.type === "number" && Number.isFinite(result.number)) {
        return result.number;
    }
    const text = result.type === "string" ? result.string?.trim() : null;
    if (text && /^\d+(?:\.\d+)?%?$/.test(text)) {
        const value = Number(text.replace(/%$/, ""));
        return Number.isFinite(value) ? value : null;
    }
    return null;
}

export async function getAcademicGradebooks() {
    const { active } = await getAcademicQuarterOverview();
    if (!active) return null;
    if (!active.courses.length) return { quarter: active.name, courses: [] };

    const assignments = getNotionClient().dataSources;
    const dataSourceId = getRequiredNotionId("ASSIGNMENTS_DATA_SOURCE_ID");
    const [pages, grades] = await Promise.all([
        collectNotionPages((cursor) =>
            assignments.query({
                data_source_id: dataSourceId,
                start_cursor: cursor,
                page_size: 100,
                sorts: [{ property: "Due Date", direction: "ascending" }],
            })
        ),
        Promise.all(active.courses.map((course) => getCalculatedCurrentGrade(course.id).catch(() => null))),
    ]);
    const courses = active.courses.map((course, index) => ({
        ...course,
        calculatedCurrentGrade: grades[index],
        rows: pages.flatMap((page) => {
            if (!isFullPage(page) || page.archived || page.in_trash) return [];
            const properties = page.properties;
            const relation = properties.Course;
            const relatedCourse = relation?.type === "relation" ? relation.relation[0] : undefined;
            const code = properties["Course Code"];
            const selectedCode = code?.type === "select" ? code.select?.name : undefined;
            // Match the existing Academic Today course attribution.
            const matchesCourse = relatedCourse
                ? relatedCourse.id === course.id
                : selectedCode && courseCodeKey(selectedCode) === courseCodeKey(course.code);
            if (!matchesCourse) return [];

            const title = properties.Assignment;
            const due = properties["Due Date"];
            const gradeStatus = properties["Grade Status"];
            const status = gradeStatus?.type === "select" ? gradeStatus.select?.name : undefined;
            const earned = properties["Points Earned"];
            const possible = properties["Points Possible"];
            const expected = properties["Expected Points"];
            const posted = status === "Graded" || status === "Missing (zero)";

            return [{
                id: page.id,
                title: (title?.type === "title" && title.title.map((part) => part.plain_text).join("")) || "Untitled assignment",
                dueDate: due?.type === "date" ? due.date?.start ?? null : null,
                gradeStatus: status ?? "Unspecified",
                postedPoints: posted && earned?.type === "number" ? earned.number : null,
                possiblePoints: possible?.type === "number" ? possible.number : null,
                anticipatedPoints: expected?.type === "number" ? expected.number : null,
            }];
        }),
    }));

    return { quarter: active.name, courses };
}
