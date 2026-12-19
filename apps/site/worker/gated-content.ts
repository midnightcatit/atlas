// The private modules' markdown, bundled into the Worker at build time. Every
// file lives under src/private/, outside the glob the client build imports, so
// its text never lands in the built HTML or in any client chunk. Wrangler loads
// .md as text (the "rules" entry in wrangler.jsonc), so each default import below
// is that file's contents as a string. The Worker serves the text from
// /api/gated once a session meets the page's tier, and nothing else ever gets it.
//
// The whole runtime track is here, not only the two gated pages: it is material
// about the author's own work, so all of it is admin only. The files are named by
// module id, the same convention the public content uses (src/content/<id>.md),
// and keyed below by the page's path form `/<track>/<slug>`.
import theRuntimeWork from '../src/private/63.md';
import compilerAndRuntime from '../src/private/64.md';
import xlaAndHlo from '../src/private/65.md';
import pjrtThePluginInterface from '../src/private/66.md';
import buffersAndTheCApi from '../src/private/67.md';
import executionAndShapes from '../src/private/68.md';
import shardingAndCollectives from '../src/private/69.md';
import backendsTpuAndGpu from '../src/private/70.md';
import tfrtUnderneath from '../src/private/71.md';
import instrumentationAndCounters from '../src/private/72.md';
import sheddingAndTuning from '../src/private/73.md';
import defendYourWork from '../src/private/74.md';
import theStackBuildAndVersionControl from '../src/private/75.md';
import theStackClustersMonitoringAndStorage from '../src/private/76.md';
import interviewDrill from '../src/private/77.md';

/** The private content, keyed by the path form `/<track>/<slug>`. */
const CONTENT: Record<string, string> = {
	'/runtime/the-runtime-work': theRuntimeWork,
	'/runtime/compiler-and-runtime': compilerAndRuntime,
	'/runtime/xla-and-hlo': xlaAndHlo,
	'/runtime/pjrt-the-plugin-interface': pjrtThePluginInterface,
	'/runtime/buffers-and-the-c-api': buffersAndTheCApi,
	'/runtime/execution-and-shapes': executionAndShapes,
	'/runtime/sharding-and-collectives': shardingAndCollectives,
	'/runtime/backends-tpu-and-gpu': backendsTpuAndGpu,
	'/runtime/tfrt-underneath': tfrtUnderneath,
	'/runtime/instrumentation-and-counters': instrumentationAndCounters,
	'/runtime/shedding-and-tuning': sheddingAndTuning,
	'/runtime/defend-your-work': defendYourWork,
	'/runtime/the-stack-build-and-version-control': theStackBuildAndVersionControl,
	'/runtime/the-stack-clusters-monitoring-and-storage': theStackClustersMonitoringAndStorage,
	'/runtime/interview-drill': interviewDrill,
};

/**
 * The raw markdown for a private module, or null when the path is not one of
 * them. The key is the same path form the client requests and the Worker gates
 * on, so the two cannot disagree: to add a private page, add its path in gated.ts,
 * put its markdown at src/private/<id>.md, and add one line here.
 */
export function gatedMarkdown(trackSlug: string, moduleSlug: string): string | null {
	return CONTENT[`/${trackSlug}/${moduleSlug}`] ?? null;
}
