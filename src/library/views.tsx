import { connection } from "next/server";
import { LibraryOverview } from "@/components/dashboard/library-overview";
import { DatabaseNotice } from "@/components/database-notice";
import { RepertoireScreen } from "@/components/repertoire/repertoire-screen";
import { NewStudyForm } from "@/components/study/new-study-form";
import { StudyList } from "@/components/study/study-list";
import { listRepertoires, repertoireSummaries } from "@/server/repertoires";
import { listStudies } from "@/server/studies";

const RECENT_STUDIES = 4;

const orNull = <T,>(work: Promise<T>): Promise<T | null> =>
  work.catch((error: unknown) => {
    console.error("[db]", error);
    return null;
  });

export async function OverviewView() {
  await connection();
  const loaded = await orNull(
    Promise.all([listStudies(RECENT_STUDIES), repertoireSummaries()]),
  );
  if (!loaded) return <DatabaseNotice what="Nghiên cứu và Repertoire" />;
  const [studies, repertoires] = loaded;
  return <LibraryOverview studies={studies} repertoires={repertoires} />;
}

export async function StudiesView() {
  await connection();
  const studies = await orNull(listStudies());
  if (!studies) return <DatabaseNotice what="Nghiên cứu" />;
  return (
    <div className="space-y-8">
      <NewStudyForm />
      <StudyList studies={studies} />
    </div>
  );
}

export async function RepertoiresView() {
  await connection();
  const repertoires = await orNull(listRepertoires());
  if (!repertoires) {
    return (
      <div className="p-6">
        <h1 className="mb-4 text-2xl font-semibold">Repertoire của tôi</h1>
        <DatabaseNotice what="Repertoire" />
      </div>
    );
  }
  return <RepertoireScreen repertoires={repertoires} />;
}
