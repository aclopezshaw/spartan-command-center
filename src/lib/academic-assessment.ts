import "server-only";

import { isFullPage } from "@notionhq/client";
import { getAcademicQuarterOverview } from "@/lib/notion";
import { getNotionClient } from "@/lib/notion-client";
import { getOperationalDateKey } from "@/lib/date";
import { getVerifiedAssessmentDetails } from "@/lib/academic-assessment-policy";

function parseGradePercentage(value: number | string | null) {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;

    const text = value?.trim();
    if (!text || !/^\d+(?:\.\d+)?%?$/.test(text)) return null;
    const percentage = Number(text.replace(/%$/, ""));
    return Number.isFinite(percentage) ? percentage : null;
}

async function getCourseGrade(courseId: string) {
    const page = await getNotionClient().pages.retrieve({ page_id: courseId });
    if (!isFullPage(page)) return null;

    const grade = page.properties["Calculated Grade %"];
    const formula = grade?.type === "formula" ? grade.formula : null;
    const value = formula?.type === "number" ? formula.number
        : formula?.type === "string" ? formula.string
        : null;
    const status = page.properties["Grade Engine Status"];

    return {
        percentage: parseGradePercentage(value),
        status: status?.type === "formula" && status.formula.type === "string"
            ? status.formula.string?.trim() || null
            : null,
    };
}

export async function getAcademicAssessment() {
    const { active } = await getAcademicQuarterOverview();
    if (!active) return null;

    const today = getOperationalDateKey();
    const courses = await Promise.all(active.courses.map(async (course) => ({
        ...course,
        grade: await getCourseGrade(course.id).catch(() => null),
        assessmentDetails: getVerifiedAssessmentDetails(course.code, active.startDate, today),
    })));

    return { quarter: active.name, courses };
}
