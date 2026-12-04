// Verified against the enrolled Winter 2026 section syllabi and Canvas on December 3.
const winter2026Policy = {
    "AID 1080": {
        syllabus: "https://classroom.galencollege.edu/courses/8298825/external_tools/5027195",
        assessments: [
            { title: "AI, Digital, and Information Literacy Reassessment", due: "2026-12-06", url: "https://classroom.galencollege.edu/courses/8298825/assignments/57468196" },
        ],
    },
    "BIO 2100": {
        syllabus: "https://classroom.galencollege.edu/courses/8272623/external_tools/5027195",
        assessments: [
            { title: "Exam 4", due: "2026-12-14", url: "https://classroom.galencollege.edu/courses/8272623/assignments/57270400" },
        ],
    },
    "GPS 1200": {
        syllabus: "https://classroom.galencollege.edu/courses/8272859/modules/items/143561107",
        assessments: [
            { title: "Week 10 Medical Terminology Quiz", due: "2026-12-06", url: "https://classroom.galencollege.edu/courses/8272859/assignments/57302821" },
            { title: "Week 11 Medical Terminology Quiz", due: "2026-12-13", url: "https://classroom.galencollege.edu/courses/8272859/assignments/57302861" },
        ],
    },
    "SOC 1305": {
        syllabus: "https://classroom.galencollege.edu/courses/8274154/external_tools/5027195",
        assessments: [
            { title: "Applying the Sociological Imagination Essay", due: "2026-12-06", url: "https://classroom.galencollege.edu/courses/8274154/assignments/57301128" },
            { title: "Exam 3", due: "2026-12-15", url: "https://classroom.galencollege.edu/courses/8274154/assignments/57301144" },
        ],
    },
};

export function getVerifiedAssessmentDetails(
    courseCode: string,
    quarterStart: string | null,
    today: string,
) {
    if (quarterStart?.slice(0, 10) !== "2026-09-28") return null;
    const code = courseCode.trim().toUpperCase().replace(/\s+/g, " ");
    if (!Object.hasOwn(winter2026Policy, code)) return null;

    const record = winter2026Policy[code as keyof typeof winter2026Policy];
    return {
        passingRequirement: "74% cumulative course grade",
        syllabus: record.syllabus,
        nextAssessment: record.assessments.find((assessment) => assessment.due >= today) ?? null,
    };
}
