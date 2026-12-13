"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { getAvatar, setAvatar } from "@/lib/db/queries";
import { readPicture } from "@/lib/avatar-image";
import { Avatar } from "@/components/Avatar";
import { AvatarCropper } from "@/components/AvatarCropper";
import { forgetLoad, useLoad } from "@/lib/use-load";
import { NAME_MAX, displayName } from "@/lib/display-name";
import { Button, ErrorText, Field, Label, LinkButton, Page } from "@/components/ui";

/** The name shown in the menu. It is kept with the login (user metadata), not in the profile table. */
function NameSetting() {
  const [name, setName] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  useEffect(() => {
    createClient().auth.getSession().then(({ data }) => setName(data.session ? displayName(data.session.user) : ""));
  }, []);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("name") ?? "").trim();
    if (!value) return;
    setState("saving");
    setError("");
    const { error } = await createClient().auth.updateUser({ data: { name: value } });
    if (error) { setError(error.message); setState("idle"); return; }
    forgetLoad("home"); // the menu reads the name from here
    setState("saved");
  }

  if (name === null) return null;
  return (
    <form onSubmit={save} className="flex flex-col gap-3 rounded-md border border-gray-200 bg-white p-4 shadow-sm">
      <Field label="Name" name="name" defaultValue={name} maxLength={NAME_MAX} autoComplete="nickname" required onChange={() => setState("idle")} />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={state === "saving"}>{state === "saving" ? "Saving…" : "Save name"}</Button>
        {state === "saved" && <span className="text-sm text-gray-500">Saved</span>}
      </div>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}

/** Add, change or remove the profile picture: pick a file on the device, crop it, then confirm. */
function PictureSetting() {
  const { data: saved, error: loadError } = useLoad(() => getAvatar(createClient()));
  const [picture, setPicture] = useState<string | null | undefined>(undefined);
  /** The picked picture, while it is being cropped (not saved yet). */
  const [picked, setPicked] = useState<ImageBitmap | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const current = picture === undefined ? saved : picture;

  /** Stop cropping and free the picked picture's memory. */
  function closeCropper() {
    picked?.close();
    setPicked(null);
  }

  async function save(next: string | null) {
    setBusy(true);
    setError("");
    try {
      await setAvatar(createClient(), next);
      setPicture(next);
      forgetLoad("home"); // the front page shows the picture
      closeCropper();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still works
    if (!f) return;
    setError("");
    try { closeCropper(); setPicked(await readPicture(f)); }
    catch (err) { setError((err as Error).message); }
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-gray-200 bg-white p-4 shadow-sm">
      <Label>Profile picture</Label>
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={onPick} />
      {picked ? (
        <AvatarCropper picture={picked} busy={busy} onConfirm={save} onCancel={closeCropper} />
      ) : (
        <div className="flex items-center gap-4">
          <Avatar src={current ?? null} size={64} />
          <Button type="button" disabled={busy} onClick={() => file.current?.click()}>
            {busy ? "Saving…" : current ? "Change picture" : "Add picture"}
          </Button>
          {current && <Button type="button" variant="secondary" disabled={busy} onClick={() => save(null)}>Remove</Button>}
        </div>
      )}
      <ErrorText>{error || loadError}</ErrorText>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Page title="Settings">
      <NameSetting />
      <PictureSetting />
      <div><LinkButton href="/" variant="secondary">Back</LinkButton></div>
    </Page>
  );
}
