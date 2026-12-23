import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile-form";
import { requireViewer } from "@/lib/auth";
import { getMaker } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit profile", robots: { index: false } };

export default async function Settings() {
  const viewer = await requireViewer("/settings");
  const maker = await getMaker(viewer.handle);
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-6 text-3xl font-bold">Edit profile</h1>
      <ProfileForm initial={{ name: maker?.name ?? "", headline: maker?.headline ?? "", bio: maker?.bio ?? "", website: maker?.website ?? "" }} />
    </div>
  );
}
