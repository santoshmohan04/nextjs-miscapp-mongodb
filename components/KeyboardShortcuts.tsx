"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "react-bootstrap/Modal";

export default function KeyboardShortcuts() {
  const router = useRouter();
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let lastKey = "";
    let lastTime = 0;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }

      if (event.key === "/") {
        const searchEl = document.querySelector<HTMLInputElement>(
          'input[type="search"], input[placeholder*="Search" i]'
        );
        if (searchEl) {
          event.preventDefault();
          searchEl.focus();
        }
        return;
      }

      if (event.key === "?") {
        event.preventDefault();
        setShowHelp((prev) => !prev);
        return;
      }

      const now = Date.now();
      if (lastKey === "g" && now - lastTime < 800) {
        const key = event.key.toLowerCase();
        if (key === "h") router.push("/home");
        else if (key === "r") router.push("/recipes");
        else if (key === "b") router.push("/bookmarkslist");
        else if (key === "n") router.push("/notes");
        else if (key === "c") router.push("/chatapp");
        lastKey = "";
        return;
      }

      lastKey = event.key.toLowerCase();
      lastTime = now;
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return (
    <Modal show={showHelp} onHide={() => setShowHelp(false)} centered>
      <Modal.Header closeButton>
        <Modal.Title>Keyboard Shortcuts</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
          <li><code>/</code> — Focus search input</li>
          <li><code>?</code> — Toggle this shortcuts dialog</li>
          <li><code>g</code> then <code>h</code> — Go to Home</li>
          <li><code>g</code> then <code>r</code> — Go to Recipes</li>
          <li><code>g</code> then <code>b</code> — Go to Bookmarks</li>
          <li><code>g</code> then <code>n</code> — Go to Notes</li>
          <li><code>g</code> then <code>c</code> — Go to Chat</li>
        </ul>
      </Modal.Body>
    </Modal>
  );
}
