import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "@exproof/ui";
import { Input } from "@exproof/ui";
import { Label } from "@exproof/ui";
import { Alert, AlertDescription } from "@exproof/ui";
import { Spinner } from "@exproof/ui";

describe("Button Component", () => {
  it("renders with default variant", () => {
    render(<Button>Click me</Button>);
    const button = screen.getByRole("button", { name: /click me/i });
    expect(button).toBeInTheDocument();
  });

  it("renders with different variants", () => {
    const { rerender } = render(<Button variant="default">Default</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();

    rerender(<Button variant="destructive">Destructive</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();

    rerender(<Button variant="outline">Outline</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();

    rerender(<Button variant="ghost">Ghost</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();

    rerender(<Button variant="link">Link</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("renders with different sizes", () => {
    const { rerender } = render(<Button size="default">Default Size</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();

    rerender(<Button size="sm">Small</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();

    rerender(<Button size="lg">Large</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();

    rerender(<Button size="icon">Icon</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("handles click events", () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);

    fireEvent.click(screen.getByRole("button"));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("is disabled when disabled prop is true", () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("shows loading spinner when isLoading is true", () => {
    render(<Button isLoading>Loading</Button>);
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("renders as child element when asChild is true", () => {
    render(
      <Button asChild>
        <a href="/test">Link Button</a>
      </Button>,
    );

    const link = screen.getByRole("link", { name: /link button/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/test");
  });
});

describe("Input Component", () => {
  it("renders with placeholder", () => {
    render(<Input placeholder="Enter text" />);
    expect(screen.getByPlaceholderText("Enter text")).toBeInTheDocument();
  });

  it("handles text input", () => {
    render(<Input placeholder="Enter email" type="email" />);
    const input = screen.getByPlaceholderText(
      "Enter email",
    ) as HTMLInputElement;

    fireEvent.change(input, { target: { value: "test@example.com" } });
    expect(input.value).toBe("test@example.com");
  });

  it("handles disabled state", () => {
    render(<Input disabled placeholder="Disabled" />);
    expect(screen.getByPlaceholderText("Disabled")).toBeDisabled();
  });

  it("handles error state", () => {
    const { container } = render(
      <Input error="Error message" placeholder="With Error" />,
    );
    expect(container.querySelector("input")).toHaveClass("border-error");
  });
});

describe("Label Component", () => {
  it("renders label text", () => {
    render(<Label>Email Address</Label>);
    expect(screen.getByText("Email Address")).toBeInTheDocument();
  });

  it("associates with input via htmlFor", () => {
    render(
      <>
        <Label htmlFor="email">Email</Label>
        <Input id="email" placeholder="Enter email" />
      </>,
    );

    const label = screen.getByText("Email");
    const input = screen.getByPlaceholderText("Enter email");

    expect(label).toHaveAttribute("for", "email");
    expect(input).toHaveAttribute("id", "email");
  });
});

describe("Alert Component", () => {
  it("renders with description", () => {
    render(
      <Alert>
        <AlertDescription>This is an alert message</AlertDescription>
      </Alert>,
    );
    expect(screen.getByText("This is an alert message")).toBeInTheDocument();
  });

  it("renders with different variants", () => {
    const { rerender } = render(
      <Alert variant="default">
        <AlertDescription>Default</AlertDescription>
      </Alert>,
    );
    expect(screen.getByText("Default")).toBeInTheDocument();

    rerender(
      <Alert variant="error">
        <AlertDescription>Error</AlertDescription>
      </Alert>,
    );
    expect(screen.getByText("Error")).toBeInTheDocument();

    rerender(
      <Alert variant="success">
        <AlertDescription>Success</AlertDescription>
      </Alert>,
    );
    expect(screen.getByText("Success")).toBeInTheDocument();

    rerender(
      <Alert variant="warning">
        <AlertDescription>Warning</AlertDescription>
      </Alert>,
    );
    expect(screen.getByText("Warning")).toBeInTheDocument();

    rerender(
      <Alert variant="info">
        <AlertDescription>Info</AlertDescription>
      </Alert>,
    );
    expect(screen.getByText("Info")).toBeInTheDocument();
  });
});

describe("Spinner Component", () => {
  it("renders spinner with default size", () => {
    render(<Spinner />);
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();
  });

  it("renders spinner with small size", () => {
    render(<Spinner size="sm" />);
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();
  });

  it("renders spinner with large size", () => {
    render(<Spinner size="lg" />);
    const svg = document.querySelector("svg.animate-spin");
    expect(svg).toBeInTheDocument();
  });
});
