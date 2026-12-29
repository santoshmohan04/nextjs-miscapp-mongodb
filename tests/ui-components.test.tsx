import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Avatar from "@/components/Avatar";
import DensityToggle from "@/components/DensityToggle";
import PasswordInput from "@/components/PasswordInput";
import SearchInput from "@/components/SearchInput";
import ThemeToggle from "@/components/ThemeToggle";
import { ToastProvider, useToast } from "@/components/ToastMessage";
import KeyboardShortcuts from "@/components/KeyboardShortcuts";

const pushMock = vi.fn();
const filterMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock("@/contexts/FilterBookmarksContext", () => ({
  useFilterBookmarks: () => ({ filter: filterMock }),
}));

describe("UI components", () => {
  beforeEach(() => {
    localStorage.clear();
    pushMock.mockReset();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  it("renders Avatar with avatarKey, profilepic, and initials fallback", () => {
    const { rerender } = render(<Avatar avatarKey="avatar-1" name="Ada Lovelace" size="lg" />);
    expect(screen.getByAltText("Ada Lovelace")).toHaveAttribute("src", "/avatars/avatar-1.svg");

    rerender(<Avatar profilepic="https://example.com/p.png" name="Ada" size="sm" />);
    expect(screen.getByAltText("Ada")).toHaveAttribute("src", "https://example.com/p.png");

    rerender(<Avatar name="Grace Hopper" size="md" />);
    expect(screen.getByText("GH")).toBeInTheDocument();

    rerender(<Avatar name="Cher" />);
    expect(screen.getByText("C")).toBeInTheDocument();
  });

  it("toggles DensityToggle and persists preference", async () => {
    render(<DensityToggle />);
    const btn = screen.getByRole("button", { name: /Switch to compact density/i });
    fireEvent.click(btn);
    expect(localStorage.getItem("ui-density")).toBe("compact");
    expect(document.documentElement.getAttribute("data-density")).toBe("compact");
    expect(screen.getByRole("button", { name: /Switch to comfortable density/i })).toBeInTheDocument();

    localStorage.setItem("ui-density", "compact");
    render(<DensityToggle />);
    await waitFor(() => {
      expect(document.documentElement.getAttribute("data-density")).toBe("compact");
    });
  });

  it("toggles ThemeToggle between light and dark", () => {
    render(<ThemeToggle />);
    const btn = screen.getByRole("button", { name: /Switch to dark mode/i });
    fireEvent.click(btn);
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(screen.getByRole("button", { name: /Switch to light mode/i })).toBeInTheDocument();
  });

  it("toggles PasswordInput visibility and shows validation error", () => {
    const registerMock = {
      name: "password",
      onChange: vi.fn(),
      onBlur: vi.fn(),
      ref: vi.fn(),
    };
    const { container } = render(
      <PasswordInput
        register={registerMock}
        error={{ type: "min", message: "Too short" }}
        placeholder="Secret"
      />
    );
    const input = screen.getByPlaceholderText("Secret") as HTMLInputElement;
    expect(input.type).toBe("password");
    expect(screen.getByText("Too short")).toBeInTheDocument();

    fireEvent.click(container.querySelector("span")!);
    expect(input.type).toBe("text");
  });

  it("renders SearchInput and calls filter", () => {
    filterMock.mockReset();
    render(<SearchInput />);
    const input = screen.getByPlaceholderText("Search bookmarks...");
    fireEvent.input(input, { target: { value: "xyz" } });
    expect(filterMock).toHaveBeenCalledWith("xyz");
  });

  it("shows and closes ToastProvider notifications and guards useToast", () => {
    function BadConsumer() {
      useToast();
      return null;
    }
    expect(() => render(<BadConsumer />)).toThrow("useToast must be used inside ToastProvider");

    function Trigger() {
      const { showToast } = useToast();
      return <button onClick={() => showToast("Saved!", "success")}>Notify</button>;
    }
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Notify" }));
    expect(screen.getByText("Saved!")).toBeInTheDocument();
  });

  it("handles KeyboardShortcuts for search, help modal, and navigation", () => {
    render(
      <div>
        <input type="search" placeholder="Search items" />
        <KeyboardShortcuts />
      </div>
    );
    const search = screen.getByPlaceholderText("Search items");
    fireEvent.keyDown(window, { key: "/" });
    expect(document.activeElement).toBe(search);

    // Keystrokes inside input should be ignored
    fireEvent.keyDown(search, { key: "?" });
    expect(screen.queryByText("Keyboard Shortcuts")).not.toBeInTheDocument();

    // Outside input: ? opens modal
    fireEvent.keyDown(window, { key: "?" });
    expect(screen.getByText("Keyboard Shortcuts")).toBeInTheDocument();

    // g then h/r/b/n/c navigates
    for (const [key, path] of [
      ["h", "/home"],
      ["r", "/recipes"],
      ["b", "/bookmarkslist"],
      ["n", "/notes"],
      ["c", "/chatapp"],
    ] as const) {
      fireEvent.keyDown(window, { key: "g" });
      fireEvent.keyDown(window, { key });
      expect(pushMock).toHaveBeenCalledWith(path);
    }
  });
});
