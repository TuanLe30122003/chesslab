-- CreateEnum
CREATE TYPE "Side" AS ENUM ('WHITE', 'BLACK');

-- CreateEnum
CREATE TYPE "EntryKind" AS ENUM ('LINE', 'POSITION');

-- CreateTable
CREATE TABLE "Position" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Position_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EngineAnalysis" (
    "id" SERIAL NOT NULL,
    "positionId" INTEGER NOT NULL,
    "engine" TEXT NOT NULL,
    "multipv" INTEGER NOT NULL,
    "depth" INTEGER NOT NULL,
    "best" TEXT,
    "lines" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EngineAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Study" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "startFen" TEXT NOT NULL,
    "orientation" "Side" NOT NULL DEFAULT 'WHITE',
    "cursor" TEXT NOT NULL DEFAULT '0',
    "nextKey" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Study_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyNode" (
    "id" SERIAL NOT NULL,
    "studyId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "parentKey" TEXT,
    "order" INTEGER NOT NULL,
    "uci" TEXT,
    "positionId" INTEGER NOT NULL,

    CONSTRAINT "StudyNode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoveAnnotation" (
    "id" SERIAL NOT NULL,
    "nodeId" INTEGER NOT NULL,
    "comment" TEXT NOT NULL DEFAULT '',
    "glyph" TEXT,
    "arrows" JSONB NOT NULL DEFAULT '[]',
    "squares" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "MoveAnnotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyVariation" (
    "id" SERIAL NOT NULL,
    "studyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nodeKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudyVariation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Repertoire" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "side" "Side" NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Repertoire_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RepertoireGroup" (
    "id" SERIAL NOT NULL,
    "repertoireId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "RepertoireGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RepertoireEntry" (
    "id" SERIAL NOT NULL,
    "repertoireId" TEXT NOT NULL,
    "groupId" INTEGER,
    "positionId" INTEGER NOT NULL,
    "kind" "EntryKind" NOT NULL DEFAULT 'LINE',
    "title" TEXT NOT NULL,
    "eco" TEXT,
    "sans" TEXT NOT NULL DEFAULT '',
    "fen" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "learned" BOOLEAN NOT NULL DEFAULT false,
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "keyPlies" INTEGER[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RepertoireEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Position_key_key" ON "Position"("key");

-- CreateIndex
CREATE UNIQUE INDEX "EngineAnalysis_positionId_engine_multipv_key" ON "EngineAnalysis"("positionId", "engine", "multipv");

-- CreateIndex
CREATE INDEX "Study_updatedAt_idx" ON "Study"("updatedAt");

-- CreateIndex
CREATE INDEX "StudyNode_positionId_idx" ON "StudyNode"("positionId");

-- CreateIndex
CREATE UNIQUE INDEX "StudyNode_studyId_key_key" ON "StudyNode"("studyId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "MoveAnnotation_nodeId_key" ON "MoveAnnotation"("nodeId");

-- CreateIndex
CREATE INDEX "StudyVariation_studyId_idx" ON "StudyVariation"("studyId");

-- CreateIndex
CREATE UNIQUE INDEX "RepertoireGroup_repertoireId_name_key" ON "RepertoireGroup"("repertoireId", "name");

-- CreateIndex
CREATE INDEX "RepertoireEntry_repertoireId_idx" ON "RepertoireEntry"("repertoireId");

-- CreateIndex
CREATE INDEX "RepertoireEntry_positionId_idx" ON "RepertoireEntry"("positionId");

-- AddForeignKey
ALTER TABLE "EngineAnalysis" ADD CONSTRAINT "EngineAnalysis_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyNode" ADD CONSTRAINT "StudyNode_studyId_fkey" FOREIGN KEY ("studyId") REFERENCES "Study"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyNode" ADD CONSTRAINT "StudyNode_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoveAnnotation" ADD CONSTRAINT "MoveAnnotation_nodeId_fkey" FOREIGN KEY ("nodeId") REFERENCES "StudyNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyVariation" ADD CONSTRAINT "StudyVariation_studyId_fkey" FOREIGN KEY ("studyId") REFERENCES "Study"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepertoireGroup" ADD CONSTRAINT "RepertoireGroup_repertoireId_fkey" FOREIGN KEY ("repertoireId") REFERENCES "Repertoire"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepertoireEntry" ADD CONSTRAINT "RepertoireEntry_repertoireId_fkey" FOREIGN KEY ("repertoireId") REFERENCES "Repertoire"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepertoireEntry" ADD CONSTRAINT "RepertoireEntry_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "RepertoireGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepertoireEntry" ADD CONSTRAINT "RepertoireEntry_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
