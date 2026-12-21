import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UnifiedScenarioExperience } from "@/components/landing/UnifiedScenarioExperience";
import { CareNetworkInteractive } from "@/components/landing/CareNetworkInteractive";
import { ConsoleShowcase } from "@/components/landing/ConsoleShowcase";
import { MascotHeroStage } from "@/components/landing/MascotHeroStage";
import LoginPage from "@/app/login/page";
import { ErrorState, StatusPill } from "@/components/ui/Primitives";
import { ApiError } from "@/lib/api";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => "/login",
}));

const loginMock = vi.fn();
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    login: loginMock,
    logout: vi.fn(),
    refreshUser: vi.fn(),
    hasPermission: () => false,
  }),
}));

describe("JeevanSetu Phase IV — Human-Readable Experience & Console Flows", () => {
  it("renders grounded CareCompanionMascot with multi-pose character frames", () => {
    const { container } = render(<MascotHeroStage />);
    const img = screen.getByRole("img", { name: /JeevanSetu Care Companion/i });
    expect(img).toHaveAttribute("src", "/images/mascot/idle.png");
    const srcs = Array.from(container.querySelectorAll("img")).map((el) =>
      el.getAttribute("src")
    );
    expect(srcs).toContain("/images/mascot/welcome.png");
    expect(srcs).toContain("/images/mascot/writing.png");
    expect(srcs).toContain("/images/mascot/thinking.png");
    expect(srcs).toContain("/images/mascot/blink.png");
    expect(srcs).toContain("/images/mascot/focused.png");
    expect(screen.getByText(/Care Journey/i)).toBeInTheDocument();
    expect(screen.queryByText(/PENDING_APPROVAL/i)).not.toBeInTheDocument();
  });

  it("synchronizes scroll-driven WhatsApp story with honest approval and escalation states", async () => {
    const Wrapper = () => {
      const [sc, setSc] = React.useState<"missed" | "financial" | "symptom">("missed");
      return <UnifiedScenarioExperience scenarioId={sc} onScenarioChange={setSc} />;
    };
    render(<Wrapper />);
    expect(screen.getByText(/One natural conversation/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Skip to ecosystem/i })).toHaveAttribute(
      "href",
      "#ecosystem"
    );

    // Cost concern must NOT mark resolved while staff review remains pending
    fireEvent.click(screen.getByRole("tab", { name: /Cost concern/i }));
    fireEvent.click(screen.getByRole("button", { name: /Remains open until reviewed/i }));
    expect(await screen.findByText(/Staff review in progress/i)).toBeInTheDocument();

    // Urgent symptoms must NOT claim clinical resolution or show celebratory mascot state
    fireEvent.click(screen.getByRole("tab", { name: /Urgent symptoms/i }));
    fireEvent.click(screen.getByRole("button", { name: /Awaiting clinical judgement/i }));
    expect(await screen.findByText(/Not yet resolved/i)).toBeInTheDocument();
    expect(screen.getByText(/Calm & alert/i)).toBeInTheDocument();
    expect(screen.queryByText(/clinical_safety_guardrail/i)).not.toBeInTheDocument();
  });

  it("allows selecting nodes in simplified CareNetworkInteractive", async () => {
    render(<CareNetworkInteractive />);
    expect(screen.getByText(/Connecting patients, conversations and care teams/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: /Coordinated outcome/i })[0]);
    expect(await screen.findByText(/Clinical decisions always stay human/i)).toBeInTheDocument();
  });

  it("switches views cleanly inside ConsoleShowcase without technical jargon", async () => {
    render(<ConsoleShowcase />);
    expect(screen.getByText(/Follow-up progress/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Follow-ups/i }));
    expect(await screen.findByText(/Staff approval needed/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Patient journey/i }));
    expect(await screen.findByText(/Recovery plan shared/i)).toBeInTheDocument();
  });

  it("validates redesigned login form, toggles password visibility, and expands demo workspace", async () => {
    render(<LoginPage />);
    expect(screen.getByRole("img", { name: /JeevanSetu Care Companion/i })).toBeInTheDocument();
    expect(screen.getByText(/Better connected/i)).toBeInTheDocument();
    expect(screen.queryByText(/JWT/i)).not.toBeInTheDocument();

    const emailInput = screen.getByLabelText(/Work email/i);
    const passwordInput = screen.getByLabelText(/^Password$/i);
    const submitBtn = screen.getByRole("button", { name: /^Sign in$/i });

    // Accessible show/hide password toggle
    fireEvent.click(screen.getByRole("button", { name: /Show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");

    // Validation error on bad email
    fireEvent.change(emailInput, { target: { value: "invalid-email" } });
    fireEvent.click(submitBtn);
    expect(await screen.findByRole("alert")).toHaveTextContent(/valid work email/i);

    // Demo workspace role selector expands and fills synthetic persona
    fireEvent.click(screen.getByRole("button", { name: /Explore demo workspace/i }));
    fireEvent.click(await screen.findByRole("button", { name: /Hospital Admin/i }));
    expect(emailInput).toHaveValue("admin@jeevansetu.health");

    loginMock.mockRejectedValueOnce(new ApiError("Invalid email or password.", 401, "UNAUTHORIZED"));
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Invalid email or password/i);
    });
  });

  it("renders StatusPill labels and ErrorState retry callback", () => {
    const onRetry = vi.fn();
    render(
      <div>
        <StatusPill status="ACTION_PENDING_APPROVAL" />
        <ErrorState message="Backend offline" onRetry={onRetry} />
      </div>
    );
    expect(screen.getByText("Action Pending Approval")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
