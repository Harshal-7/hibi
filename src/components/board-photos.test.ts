import { afterEach, beforeEach, expect, test, vi } from "vitest";

// What a browser has and Node doesn't: a canvas that writes what it was given.
class FakeImage { src = ""; naturalWidth = 40; naturalHeight = 30; decode = async () => undefined; }
const canvas = () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, drawImage() {} }), toBlob: (done: (b: Blob) => void, type: string) => done(new Blob(["photo"], { type })) });
let asked: string[] = [], answer = (_: string) => 200;
beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  asked = [];
  answer = () => 200;
  vi.stubGlobal("Image", FakeImage);
  vi.stubGlobal("document", { createElement: canvas });
  vi.stubGlobal("fetch", async (url: string) => { asked.push(url); return new Response(null, { status: answer(url) }); });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const add = async (n: number) => { const { addPhoto } = await import("./board-photos"), ids = []; for (let i = 0; i < n; i++) ids.push(await addPhoto(new Blob(["x"]))); await vi.advanceTimersByTimeAsync(10); return ids; };
const times = (id: string | null) => asked.filter((url) => url.endsWith(`/${id}`)).length;

test("a photo is sent once", async () => {
  const [a] = await add(1);
  await vi.advanceTimersByTimeAsync(120_000);
  expect(times(a)).toBe(1);
});
test("one that can't be sent is tried again until it can", async () => {
  answer = () => 500;
  const [a] = await add(1);
  expect(times(a)).toBe(1);
  await vi.advanceTimersByTimeAsync(3000);
  expect(times(a)).toBe(2);
  answer = () => 200;
  await vi.advanceTimersByTimeAsync(60_000);
  expect(times(a)).toBe(3);
});
test("one that can't be sent doesn't hold up the ones behind it, and one the server won't take is given up", async () => {
  let first = "", status = 500;
  answer = (url) => (url === (first ||= url) ? status : 200);
  const [a, b] = await add(2);
  await vi.advanceTimersByTimeAsync(3000);
  expect([times(a) > 1, times(b)]).toEqual([true, 1]);
  status = 400;
  await vi.advanceTimersByTimeAsync(60_000);
  const tried = times(a);
  await vi.advanceTimersByTimeAsync(300_000);
  expect(times(a)).toBe(tried);
});
