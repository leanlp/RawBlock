import { Info } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

interface ProvenanceBadgeProps {
    source: "Live Node" | "Node Snapshot" | "Cached Snapshot" | "Public API" | "Public API Fallback" | "Unverified Source";
    timestamp?: string; // ISO string or human string
    latencyMs?: number;
    className?: string;
}

export default function ProvenanceBadge({ source, timestamp, latencyMs, className = "" }: ProvenanceBadgeProps) {
    const { t } = useTranslation();
    const isLive = source === "Live Node";
    const isPublic = source === "Public API";
    const isFallback = source === "Public API Fallback";
    const isCached = source === "Cached Snapshot";
    const isNodeSnapshot = source === "Node Snapshot";
    const isUnverified = source === "Unverified Source";

    return (
        <div className={`flex items-center gap-2 px-2 py-1 rounded bg-slate-900/50 border border-slate-800 ${className}`}>

            {/* Health / Source Indicator */}
            <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                    {isLive && (
                        <>
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </>
                    )}
                    {isCached && <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>}
                    {isPublic && <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-400" />}
                    {isFallback && <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>}
                    {isNodeSnapshot && <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>}
                    {isUnverified && <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-500"></span>}
                </span>
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                    {isLive && t.components.provenance.liveNode}
                    {isCached && t.components.provenance.cachedSnapshot}
                    {isPublic && t.components.provenance.publicApi}
                    {isFallback && t.components.provenance.publicApiFallback}
                    {isNodeSnapshot && t.components.provenance.nodeSnapshot}
                    {isUnverified && t.components.provenance.unverifiedSource}
                </span>
            </div>

            {/* Separator */}
            <div className="w-px h-3 bg-slate-700"></div>

            {/* Metadata (Time / Latency) */}
            <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                {timestamp && <span>{timestamp}</span>}
                {latencyMs && <span>{latencyMs}ms</span>}
            </div>

            {/* Explanation Tooltip (Simplified for visual space) */}
            <div className="group relative ml-1 flex items-center justify-center cursor-help">
                <Info size={12} className="text-slate-600 hover:text-slate-400 transition-colors" />
                <div className="absolute top-full right-0 mt-2 w-48 p-2 rounded bg-slate-800 text-xs text-slate-300 border border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl">
                    {isLive && t.components.provenance.liveTooltip}
                    {isCached && t.components.provenance.cachedTooltip}
                    {isPublic && t.components.provenance.publicApiTooltip}
                    {isFallback && t.components.provenance.fallbackTooltip}
                    {isNodeSnapshot && t.components.provenance.nodeSnapshotTooltip}
                    {isUnverified && t.components.provenance.unverifiedSourceTooltip}
                </div>
            </div>

        </div>
    );
}
