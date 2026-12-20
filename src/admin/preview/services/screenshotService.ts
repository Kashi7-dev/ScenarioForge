import { toPng } from "html-to-image";

export interface ScreenshotOptions {
  filename?: string;
  pixelRatio?: number;
  backgroundColor?: string;
}

export interface ScreenshotResult {
  success: boolean;
  dataUrl?: string;
  filename?: string;
  error?: string;
}

export async function captureScreenshot(
  element: HTMLElement,
  options: ScreenshotOptions = {},
): Promise<ScreenshotResult> {
  try {
    if (!element) {
      throw new Error("Screenshot target was not found.");
    }

    const {
      filename = `scenarioforge-${Date.now()}.png`,
      pixelRatio = 2,
      backgroundColor = "#ffffff",
    } = options;

    const dataUrl = await toPng(element, {
      pixelRatio,
      backgroundColor,
      cacheBust: true,
      skipAutoScale: false,
      filter: (node) => {
        if (!(node instanceof HTMLElement)) {
          return true;
        }

        return !node.hasAttribute("data-screenshot-ignore");
      },
    });

    return {
      success: true,
      dataUrl,
      filename,
    };
  } catch (error) {
    console.error("Screenshot capture failed:", error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to capture screenshot.",
    };
  }
}

export function downloadScreenshot(
  dataUrl: string,
  filename: string,
) {
  const link = document.createElement("a");

  link.href = dataUrl;
  link.download = filename;

  document.body.appendChild(link);

  link.click();

  link.remove();
}