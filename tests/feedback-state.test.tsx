import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EmptyState, ErrorState, LoadingState } from "@/components/FeedbackState";

describe("feedback states", () => {
  it("announces loading status", () => {
    render(<LoadingState label="Loading recipes" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading recipes");
  });

  it("shows a named empty state and its action", () => {
    render(<EmptyState title="No recipes" description="Add a recipe to begin." action={<button>Add recipe</button>} />);
    expect(screen.getByRole("heading", { name: "No recipes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add recipe" })).toBeInTheDocument();
  });

  it("announces an error and retries when requested", () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Could not load recipes" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load recipes");
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
