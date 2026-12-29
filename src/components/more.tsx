"use client";

import { longDay, many } from "@/lib/day";
import { did, due, inList } from "@/lib/planner/rules";

import { useApp } from "./app-context";
import { Icon, Tile, type IconName } from "./icon";
import type { Tone } from "@/lib/planner/types";

function Line({ icon, tone, name, sub, thin, end = <Icon name="chevron-right" />, ...button }: { icon: IconName; tone: Tone; name: string; sub: React.ReactNode; thin?: boolean; end?: React.ReactNode } & React.ComponentProps<"button">) {
  return <li className={thin ? "thin" : ""}><button type="button" {...button}><Tile x={{ tile: tone, icon }} size="sm" /><div className="txt"><b>{name}</b><span>{sub}</span></div>{end}</button></li>;
}

export function MorePage({ hello }: { hello: React.ReactNode }) {
  const { p, today, go, hidden, setHidden, change, lock } = useApp(), on = p.habits.filter((h) => due(p, h, today)), last = p.profile.lastDownload;
  const download = () => {
    const a = document.createElement("a");
    a.href = "/api/backup";
    a.download = "";
    a.click();
    change([{ do: "profile", lastDownload: today }]);
  };
  return (
    <>
      <div className="top"><div className="hello">{hello}</div></div>
      <section className="panel glass">
        <div className="p-body">
          <ul className="mlist">
            <Line thin icon="list-checks" tone="teal" name="To-dos" sub={`${many(inList(p, "inbox", today).length, "thing")} in the inbox`} onClick={() => go("To-dos")} />
            <Line thin icon="repeat" tone="red" name="Habits" sub={`${on.filter((h) => did(p, h, today)).length} of ${on.length} done today`} onClick={() => go("Habits")} />
            <Line icon="eye-off" tone="slate" name="Hide private things" sub={<>Blurs private goals and what’s linked<em>. Key: H</em></>} end={<i className="sw" />} role="switch" aria-checked={hidden} onClick={() => setHidden(!hidden)} />
            <Line icon="download" tone="blue" name="Download everything" sub={last ? `Last time: ${longDay(last)}` : "One file with all your data"} end={null} onClick={download} />
            <Line icon="lock" tone="night" name="Lock Hibi" sub="Asks for your passphrase next time" end={null} onClick={lock} />
          </ul>
        </div>
      </section>
    </>
  );
}
