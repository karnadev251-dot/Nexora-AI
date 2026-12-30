"use client";
import { Background, Controls, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import Link from "next/link";
import { useState } from "react";
import { Connection } from "@/components/universe/connection";
import { bottlenecks, depth, route, type Link as Rel } from "@/lib/graph";

export type TopicInfo = { id: string; name: string; subject: string; confidence: number | null; completed: boolean; minutes: number };
const fill = (c: number | null) => (c === null ? "#FFFFFF" : c >= 4 ? "#A8C8B5" : c === 3 ? "#E6F3EC" : "#F6E3B4");

export function UniverseMap({ topics, links }: { topics: TopicInfo[]; links: Rel[] }) {
  const [selected, setSelected] = useState("");
  const subjects = [...new Set(topics.map((t) => t.subject))];
  const name = (id: string) => topics.find((t) => t.id === id)?.name ?? "";
  const used = new Map<string, number>();

  const nodes: Node[] = subjects.map((s, i) => ({ id: s, position: { x: i * 420, y: 0 }, data: { label: s }, style: { background: "#063B2B", color: "#fff" } }));
  const edges: Edge[] = links.map((l) => ({ id: `${l.from}-${l.to}`, source: l.from, target: l.to, animated: l.to === selected }));
  for (const t of topics) {
    const row = depth(t.id, links);
    const key = `${t.subject}:${row}`;
    const col = used.get(key) ?? 0;
    used.set(key, col + 1);
    nodes.push({ id: t.id, position: { x: subjects.indexOf(t.subject) * 420 + col * 175 - 80, y: 100 + row * 110 }, data: { label: t.name }, style: { background: fill(t.confidence), color: "#202B26" } });
    if (row === 0) edges.push({ id: `s-${t.id}`, source: t.subject, target: t.id, style: { strokeDasharray: "4" } });
  }

  const topic = topics.find((t) => t.id === selected);
  const done = new Set(topics.filter((t) => t.completed || (t.confidence ?? 0) >= 4).map((t) => t.id));

  return (
    <div className="space-y-3">
      {bottlenecks(links, done).length > 0 && (
        <section className="nx-card p-4">
          <h2 className="font-semibold">Unblock these first</h2>
          {bottlenecks(links, done).slice(0, 3).map((b) => (
            <button key={b.id} type="button" className="block min-h-11 underline" onClick={() => setSelected(b.id)}>{name(b.id)}: holds back {b.blocks} topic(s)</button>
          ))}
        </section>
      )}
      <label className="block">Choose a topic
        <select value={selected} onChange={(e) => setSelected(e.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--nx-sage)] bg-white px-3">
          <option value="">Tap a topic on the map or pick here</option>
          {topics.map((t) => <option key={t.id} value={t.id}>{t.subject}: {t.name}</option>)}
        </select>
      </label>
      <div className="nx-card h-[55vh]">
        <ReactFlow nodes={nodes} edges={edges} fitView minZoom={0.2} nodesDraggable={false} nodesConnectable={false}
          onNodeClick={(_, n) => { if (topics.some((t) => t.id === n.id)) setSelected(n.id); }}>
          <Background /><Controls showInteractive={false} />
        </ReactFlow>
      </div>
      {topic && (
        <section className="nx-card space-y-1 p-4">
          <h2 className="font-semibold">{topic.name}</h2>
          <p>Your confidence: {topic.confidence === null ? "not studied yet" : `${topic.confidence}/5`}</p>
          <p>Needs first: {links.filter((l) => l.to === topic.id).map((l) => name(l.from)).join(", ") || "none"}</p>
          <p>Leads to: {links.filter((l) => l.from === topic.id).map((l) => name(l.to)).join(", ") || "none"}</p>
          <p>Time logged: {topic.minutes} minutes</p>
          <h3 className="font-medium">Your route</h3>
          <ol className="list-decimal pl-5">
            {route(topic.id, links, done).map((id) => {
              const c = topics.find((t) => t.id === id)?.confidence;
              return <li key={id}>{name(id)} ({c == null ? "not studied" : `${c}/5`})</li>;
            })}
          </ol>
          <Connection key={topic.id} question={`How does ${topic.name} (${topic.subject}) connect to these: ${links.filter((l) => l.to === topic.id || l.from === topic.id).map((l) => name(l.to === topic.id ? l.from : l.to)).join(", ") || "other topics in the subject"}? Keep it short.`} />
          <Link className="nx-button-primary" href={`/tutor?ask=${encodeURIComponent(`Explain ${topic.name} (${topic.subject})`)}`}>Ask the AI tutor</Link>
        </section>
      )}
    </div>
  );
}
