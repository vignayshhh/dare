"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  Image as ImageIcon,
  Video,
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useVerdictsStore } from "@/stores/useVerdictsStore";
import {
  buildLocalMediaPreview,
  type LocalMediaPreview,
  uploadOptimizedMedia,
} from "@/utils/mediaUpload";
import type { VerdictMediaType, VerdictScope } from "@/types/verdict";

import "./create-verdict-cinematic.css";

const TOPICS = [
  "Memes",
  "Movies",
  "Sports",
  "Gaming",
  "AI",
  "Technology",
  "Anime",
  "Music",
  "Celebrities",
  "College Life",
  "Relationships",
  "Food",
  "Travel",
  "Fashion",
];

interface MediaItem extends LocalMediaPreview {
  id: string;
}

export function CreateVerdictScreen({
  onBack,
  onCreated,
}: {
  onBack: () => void;
  onCreated?: () => void;
}) {
  const { user } = useAuthStore();
  const { createVerdict, creating } = useVerdictsStore();
  const [media, setMedia] = useState<MediaItem | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [choiceOne, setChoiceOne] = useState("Yes");
  const [choiceTwo, setChoiceTwo] = useState("No");
  const [scope, setScope] = useState<VerdictScope>("friends");
  const [topic, setTopic] = useState("Memes");
  const [preparing, setPreparing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const cleanupPreviews = () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = [];
  };

  useEffect(() => () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const canCreate =
    Boolean(user?.id && file && media && question.trim() && choiceOne.trim() && choiceTwo.trim()) &&
    !creating &&
    !preparing &&
    !uploading;

  const pickFile = () => fileInputRef.current?.click();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    try {
      setErrorMessage("");
      setPreparing(true);
      const preview = await buildLocalMediaPreview(selected, "verdict");
      cleanupPreviews();
      previewUrlsRef.current = [preview.url];
      if (preview.thumbnail?.startsWith("blob:")) {
        previewUrlsRef.current.push(preview.thumbnail);
      }
      setFile(selected);
      setMedia({ ...preview, id: `${Date.now()}` });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to prepare this media.",
      );
    } finally {
      setPreparing(false);
    }
  };

  const removeMedia = () => {
    cleanupPreviews();
    setFile(null);
    setMedia(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const submit = async () => {
    if (!canCreate || !file || !media || !user?.id) return;
    try {
      setErrorMessage("");
      setUploading(true);
      const uploaded = await uploadOptimizedMedia({
        source: file,
        userId: user.id,
        context: "verdict",
        fileName: file.name,
      });
      await createVerdict({
        question: question.trim(),
        description: description.trim(),
        choiceOneText: choiceOne.trim(),
        choiceTwoText: choiceTwo.trim(),
        mediaUrl: uploaded.url,
        mediaType:
          uploaded.mediaKind === "video"
            ? "VIDEO"
            : file.type === "image/gif"
              ? "GIF"
              : ("PHOTO" as VerdictMediaType),
        scope,
        topic: scope === "topics" ? topic : null,
      });
      cleanupPreviews();
      onCreated?.();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create verdict.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="screen-container create-verdict-screen cv-create">

      <header className="cv-header">
        <div className="cv-header-inner">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            disabled={uploading || creating}
            className="cv-back"
          >
            <ArrowLeft size={20} />
          </button>
          <span>Create verdict</span>
          <span className="cv-header-spacer" aria-hidden="true" />
        </div>
      </header>

      <main className="cv-main">
        <div className="cv-body">
          <div className="cv-intro"><span>VERDICT</span><h1>Let your friends<br />make the call.</h1></div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {!media ? (
            <button
              type="button"
              onClick={pickFile}
              className="cv-upload"
              disabled={preparing || uploading || creating}
            >
              <div>
                <div className="cv-camera">
                  <Camera size={28} />
                </div>
                <div className="text-[18px] font-black">
                  {preparing ? "Preparing..." : "Start with a photo or video"}
                </div>
                <div className="mt-1 text-sm font-semibold text-white/40">
                  Photos, videos & GIFs
                </div>
              </div>
            </button>
          ) : (
            <div className="cv-preview">
              <div className="relative">
                {media.type === "video" ? (
                  <video
                    src={media.url}
                    className="max-h-[48dvh] w-full object-contain"
                    controls
                    playsInline
                  />
                ) : (
                  <img
                    src={media.url}
                    alt="Verdict media"
                    className="max-h-[48dvh] w-full object-contain"
                  />
                )}
                <button
                  type="button"
                  onClick={removeMedia}
                  className="cv-remove"
                  aria-label="Remove media"
                  disabled={uploading || creating}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="cv-media-caption">
                <div className="cv-media-icon">
                  {media.type === "video" ? <Video size={21} /> : <ImageIcon size={21} />}
                </div>
                <div>
                  <div className="font-black text-white">
                    {media.type === "video" ? "Video selected" : "Image selected"}
                  </div>
                  <div className="text-sm font-bold text-white/38">
                    {media.sizeLabel}
                  </div>
                </div>
              </div>
            </div>
          )}

          <section className="cv-section">
            <label className="mb-2 block text-[12px] font-black uppercase tracking-[0.14em] text-white">
              The question
            </label>
            <input
              id="create-verdict-question"
              aria-label="The question"
              value={question}
              onChange={(event) =>
                setQuestion(event.target.value.replace(/\r?\n/g, "").slice(0, 90))
              }
              placeholder="Keep the haircut?"
              maxLength={90}
              className="w-full bg-transparent text-[22px] font-black leading-tight tracking-[-0.03em] text-white outline-none placeholder:text-white/24"
            />
            <div className="mt-2 text-right text-[11px] font-bold text-white/30">
              {question.length}/90
            </div>
          </section>

          <section className="cv-section">
            <label className="mb-2 block text-[12px] font-black uppercase tracking-[0.14em] text-white/38">
              A little context (optional)
            </label>
            <textarea
              aria-label="A little context, optional"
              value={description}
              onChange={(event) => setDescription(event.target.value.slice(0, 2000))}
              placeholder="Anything your friends should know?"
              rows={3}
              className="w-full resize-none bg-transparent text-[15px] font-semibold leading-relaxed text-white outline-none placeholder:text-white/24"
            />
          </section>

          <section className="cv-section">
            <label className="mb-3 block text-[12px] font-black uppercase tracking-[0.14em] text-white">
              Two sides. One verdict.
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={choiceOne}
                onChange={(event) => setChoiceOne(event.target.value.slice(0, 28))}
                placeholder="Keep"
                className="cv-choice cv-choice-white"
                aria-label="First choice"
              />
              <input
                value={choiceTwo}
                onChange={(event) => setChoiceTwo(event.target.value.slice(0, 28))}
                placeholder="Change"
                className="cv-choice"
                aria-label="Second choice"
              />
            </div>
          </section>

          <section className="cv-section">
            <label className="mb-3 block text-[12px] font-black uppercase tracking-[0.14em] text-white/38">
              Who gets a say?
            </label>
            <div className="cv-audience">
              {(["friends", "topics"] as VerdictScope[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setScope(item)}
                  aria-pressed={scope === item}
                >
                  {scope === item && <Check className="mr-1 inline" size={14} />}
                  {item}
                </button>
              ))}
            </div>
            {scope === "topics" && (
              <div className="cv-topics">
                {TOPICS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    aria-pressed={topic === item}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </section>
          {errorMessage && <p className="cv-error" role="alert">{errorMessage}</p>}
        </div>
      </main>

      <footer className="cv-footer">
        <div className="cv-footer-inner">
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!canCreate}
            className="cv-submit"
            aria-busy={uploading || creating}
          >
            {uploading || creating ? (
              <>
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
                Publishing...
              </>
            ) : (
              <>
                Post verdict
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
