"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addComment, deleteComment } from "@/lib/actions";
import { MakerBadge } from "./pills";
import { Button, buttonVariants } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { UserAvatar } from "./user-avatar";

export type CommentNode = {
  id: string; body: string; deleted: boolean; when: string; iso: string; isMaker: boolean; canDelete: boolean;
  user: { name: string | null; handle: string; image: string | null };
  replies: CommentNode[];
};

type FormProps = { productId: string; parentId?: string; onDone?: () => void };

function CommentForm({ productId, parentId, onDone }: FormProps) {
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await addComment({ productId, parentId: parentId ?? null, body });
          if (!result.ok) return void toast.error(result.error);
          setBody("");
          onDone?.();
        });
      }}
    >
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} required maxLength={2000} rows={3} autoFocus={Boolean(parentId)}
        aria-label={parentId ? "Your reply" : "Your comment"} placeholder={parentId ? "Write a reply" : "Ask a question or share what you think"} />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || body.trim().length < 2}>{pending ? "Posting…" : parentId ? "Post reply" : "Post comment"}</Button>
        {onDone && <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>}
      </div>
    </form>
  );
}

function Comment({ node, productId, signedIn, depth }: { node: CommentNode; productId: string; signedIn: boolean; depth: number }) {
  const [replying, setReplying] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <li>
      <div className="flex gap-3">
        <UserAvatar name={node.deleted ? null : node.user.name} image={node.deleted ? null : node.user.image} />
        <div className="min-w-0 flex-1">
          {node.deleted ? (
            <p className="py-1 text-sm text-muted-foreground">This comment was removed.</p>
          ) : (
            <>
              <p className="flex flex-wrap items-center gap-x-2 text-sm">
                <Link href={`/makers/${node.user.handle}`} className="font-semibold hover:underline">{node.user.name ?? node.user.handle}</Link>
                {node.isMaker && <MakerBadge />}
                <time dateTime={node.iso} className="text-muted-foreground">{node.when}</time>
              </p>
              <p className="mt-1 text-sm break-words whitespace-pre-line">{node.body}</p>
              <div className="mt-1 -ml-2 flex">
                {signedIn && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setReplying(true)}>Reply</Button>}
                {node.canDelete && (
                  <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={pending}
                    onClick={() => startTransition(async () => {
                      const result = await deleteComment(node.id);
                      if (!result.ok) toast.error(result.error);
                    })}>
                    Remove
                  </Button>
                )}
              </div>
            </>
          )}
          {replying && <div className="mt-2"><CommentForm productId={productId} parentId={node.id} onDone={() => setReplying(false)} /></div>}
        </div>
      </div>
      {node.replies.length > 0 && (
        // Stop indenting after a few levels so deep threads stay readable on a phone.
        <ul className={`mt-4 space-y-4 ${depth < 4 ? "ml-4 border-l pl-3 sm:pl-5" : ""}`}>
          {node.replies.map((r) => <Comment key={r.id} node={r} productId={productId} signedIn={signedIn} depth={depth + 1} />)}
        </ul>
      )}
    </li>
  );
}

export function Discussion({ thread, productId, signedIn, signInHref }: { thread: CommentNode[]; productId: string; signedIn: boolean; signInHref: string }) {
  return (
    <div className="space-y-6">
      {signedIn ? <CommentForm productId={productId} /> : <Link href={signInHref} className={buttonVariants({ variant: "outline" })}>Sign in to comment</Link>}
      {thread.length > 0 && (
        <ul className="space-y-6">{thread.map((n) => <Comment key={n.id} node={n} productId={productId} signedIn={signedIn} depth={0} />)}</ul>
      )}
    </div>
  );
}
