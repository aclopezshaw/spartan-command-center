import Link from "next/link";
import { redirect } from "next/navigation";
import NavBar from "@/app/components/NavBar";
import PageHeader from "@/app/components/PageHeader";
import { getAcademicGradebooks } from "@/lib/academic-gradebooks";
import { hasAuthorizedSession } from "@/lib/auth";
import { formatDueDate } from "@/lib/date";

export const metadata = { title: "Assessment | Spartan Medical Unit" };

export default async function AssessmentPage() {
    if (!(await hasAuthorizedSession())) redirect("/");

    let gradebooks: Awaited<ReturnType<typeof getAcademicGradebooks>> = null;
    let unavailable = false;
    try {
        gradebooks = await getAcademicGradebooks();
    } catch {
        unavailable = true;
    }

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
                    <p className="mt-4 text-sm text-slate-300">
                        Posted points and anticipated points come from separate Notion fields. A dash means no value is recorded for that column.
                    </p>
                </section>
                {unavailable && <p role="alert" className="text-amber-200">Gradebooks are temporarily unavailable. Refresh to try again.</p>}
                {!unavailable && !gradebooks && <p className="text-slate-300">No active academic quarter is configured.</p>}
                {gradebooks && (
                    <section aria-labelledby="active-quarter" className="space-y-4">
                        <h2 id="active-quarter" className="text-xl font-bold text-cyan-100">{gradebooks.quarter} gradebooks</h2>
                        {!gradebooks.courses.length && <p className="text-slate-300">No courses are available for this quarter.</p>}
                        {gradebooks.courses.map((course, index) => (
                            <details key={course.id} open={index === 0} className="border border-cyan-800 bg-slate-950">
                                <summary className="cursor-pointer px-4 py-4 font-bold text-cyan-100 focus-visible:outline focus-visible:outline-cyan-300">
                                    {course.code} {course.name}
                                    <span className="ml-3 text-sm font-normal text-slate-400">{course.rows.length} assignments</span>
                                </summary>
                                {course.rows.length === 0 ? (
                                    <p className="px-4 pb-4 text-sm text-slate-300">No assignments are available for this course.</p>
                                ) : (
                                    <div className="overflow-x-auto focus-visible:outline focus-visible:outline-cyan-300" tabIndex={0} role="region" aria-label={`${course.code || course.name} gradebook`}>
                                        <table className="w-full min-w-[44rem] text-left text-sm">
                                            <caption className="sr-only">{course.code} {course.name} gradebook</caption>
                                            <thead className="border-y border-cyan-900 bg-cyan-950/40">
                                                <tr>
                                                    <th scope="col" className="p-3">Assignment</th>
                                                    <th scope="col" className="p-3">Due</th>
                                                    <th scope="col" className="p-3">Grade status</th>
                                                    <th scope="col" className="p-3 text-right">Posted points</th>
                                                    <th scope="col" className="p-3 text-right text-amber-200">Anticipated points</th>
                                                    <th scope="col" className="p-3 text-right">Possible points</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-800">
                                                {course.rows.map((row) => (
                                                    <tr key={row.id}>
                                                        <th scope="row" className="p-3 font-medium">{row.title}</th>
                                                        <td className="whitespace-nowrap p-3 text-slate-300">{row.dueDate ? formatDueDate(row.dueDate) : "—"}</td>
                                                        <td className="p-3 text-slate-300">{row.gradeStatus}</td>
                                                        <td className="p-3 text-right tabular-nums">{row.postedPoints ?? "—"}</td>
                                                        <td className="p-3 text-right tabular-nums text-amber-200">{row.anticipatedPoints ?? "—"}</td>
                                                        <td className="p-3 text-right tabular-nums text-slate-300">{row.possiblePoints ?? "—"}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </details>
                        ))}
                    </section>
                )}
            </div>
        </main>
    );
}
