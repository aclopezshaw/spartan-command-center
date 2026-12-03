import Link from "next/link";
import { redirect } from "next/navigation";
import NavBar from "@/app/components/NavBar";
import PageHeader from "@/app/components/PageHeader";
import { getAcademicAssessment } from "@/lib/academic-assessment";
import { hasAuthorizedSession } from "@/lib/auth";
import { formatDueDate } from "@/lib/date";

export const metadata = { title: "Assessment | Spartan Medical Unit" };

const gradeFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export default async function AssessmentPage() {
    if (!(await hasAuthorizedSession())) redirect("/");

    const assessment = await getAcademicAssessment().catch(() => undefined);

    return (
        <main className="min-h-screen bg-black p-4 font-mono text-slate-100 sm:p-6">
            <div className="mx-auto max-w-6xl space-y-6">
                <NavBar />
                <section className="border border-cyan-600/60 bg-slate-950 p-4 sm:p-6">
                    <PageHeader eyebrow="Spartan Medical Unit" title="Assessment" />
                    <nav aria-label="Spartan Medical Unit" className="mt-4 flex gap-4 text-sm">
                        <Link href="/medical-unit" className="text-cyan-300 underline underline-offset-4">Overview</Link>
                        <span aria-current="page" className="font-bold text-cyan-100">Assessment</span>
                    </nav>
                </section>

                <section aria-labelledby="current-grades" className="space-y-4">
                    <div>
                        <h2 id="current-grades" className="text-xl font-bold text-cyan-100">Current grades</h2>
                        {assessment && <p className="mt-1 text-sm text-slate-400">{assessment.quarter}</p>}
                    </div>

                    {assessment === undefined && (
                        <p role="alert" className="text-amber-200">Course grades are temporarily unavailable. Refresh to try again.</p>
                    )}
                    {assessment === null && <p className="text-slate-300">No active academic quarter is configured.</p>}
                    {assessment?.courses.length === 0 && <p className="text-slate-300">No courses are available for this quarter.</p>}
                    {assessment && assessment.courses.length > 0 && (
                        <ul className="grid gap-3 sm:grid-cols-2">
                            {assessment.courses.map(({ id, code, name, grade, assessmentDetails }) => {
                                const percentage = grade?.percentage ?? null;
                                const next = assessmentDetails?.nextAssessment;

                                return (
                                    <li key={id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 border border-cyan-800 bg-slate-950 p-4 sm:p-5">
                                        <div>
                                            <h3 className="font-bold text-cyan-100">{code || name}</h3>
                                            {code && <p className="mt-1 text-sm text-slate-300">{name}</p>}
                                        </div>
                                        <p className="text-right font-bold tabular-nums text-cyan-200">
                                            {percentage === null ? (
                                                <span className="text-sm text-slate-300">Unavailable</span>
                                            ) : (
                                                <span className="text-2xl sm:text-3xl">{gradeFormat.format(percentage)}%</span>
                                            )}
                                        </p>
                                        {grade?.status && <p className="col-span-2 text-xs text-slate-400">{grade.status}</p>}
                                        {assessmentDetails && (
                                            <dl className="col-span-2 grid gap-3 border-t border-slate-800 pt-3 text-sm">
                                                <div>
                                                    <dt className="text-xs text-slate-400">Passing requirement</dt>
                                                    <dd className="mt-1">
                                                        <a href={assessmentDetails.syllabus} className="text-cyan-100 underline underline-offset-4">
                                                            {assessmentDetails.passingRequirement}
                                                        </a>
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-xs text-slate-400">Next major assessment</dt>
                                                    <dd className="mt-1">
                                                        {next ? (
                                                            <>
                                                                <a href={next.url} className="text-cyan-100 underline underline-offset-4">{next.title}</a>
                                                                <time dateTime={next.due} className="ml-2 whitespace-nowrap text-xs text-slate-400">
                                                                    {formatDueDate(next.due)}
                                                                </time>
                                                            </>
                                                        ) : "None scheduled in the verified list"}
                                                    </dd>
                                                </div>
                                            </dl>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </div>
        </main>
    );
}
