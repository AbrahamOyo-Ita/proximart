"use client";

import { Button } from "@proximart/ui";
import { Camera, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * A camera that asks once, explains a refusal, and always leaves a way through.
 *
 * The stream is requested only after a tap (browsers require it), stopped on
 * unmount, and every failure ends with a file-picker fallback rather than a
 * dead end.
 */
export function SelfieCapture({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (next: string | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "starting" | "live" | "denied">("idle");

  const stop = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => stop, []);

  const start = async () => {
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setState("live");
    } catch {
      setState("denied");
    }
  };

  const snap = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    const edge = 640;
    canvas.width = edge;
    canvas.height = edge;
    const context = canvas.getContext("2d");
    if (!context) return;
    const size = Math.min(video.videoWidth, video.videoHeight) || edge;
    context.drawImage(
      video,
      (video.videoWidth - size) / 2,
      (video.videoHeight - size) / 2,
      size,
      size,
      0,
      0,
      edge,
      edge,
    );
    onChange(canvas.toDataURL("image/webp", 0.8));
    stop();
    setState("idle");
  };

  const fromFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-square w-40 overflow-hidden rounded-lg border border-line bg-surface-muted">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Your selfie for identity checks" className="size-full object-cover" />
        ) : state === "live" ? (
          <video ref={videoRef} playsInline muted className="size-full object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-ink-muted">
            <Camera aria-hidden="true" className="size-6" strokeWidth={1.5} />
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {value ? (
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                onChange(null);
                void start();
              }}
              leftIcon={<RefreshCw aria-hidden="true" className="size-4" />}
            >
              Retake
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}>
              Remove
            </Button>
          </>
        ) : state === "live" ? (
          <Button type="button" size="sm" onClick={snap} leftIcon={<Camera aria-hidden="true" className="size-4" />}>
            Take photo
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void start()}
            isLoading={state === "starting"}
            loadingText="Opening camera…"
            leftIcon={<Camera aria-hidden="true" className="size-4" />}
          >
            Open camera
          </Button>
        )}

        <Button type="button" size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>
          Use a photo instead
        </Button>
      </div>

      {state === "denied" ? (
        <p role="alert" className="text-caption text-danger-ink">
          The camera is blocked. You can allow it in your browser settings, or upload a clear photo of
          your face instead — either works.
        </p>
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="user"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) fromFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
