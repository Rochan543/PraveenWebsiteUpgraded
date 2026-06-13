import { useState, useRef } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const BASE = () => {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b.slice(0, -1) : b;
};

interface ImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  className?: string;
}

interface MultiImageUploadProps {
  values: string[];
  onChange: (urls: string[]) => void;
  label?: string;
  maxImages?: number;
  className?: string;
}

export function ImageUpload({ value, onChange, label = "Upload Image", className }: ImageUploadProps) {
  const { token } = useAuth() as any;
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch(`${BASE()}/api/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (!r.ok) throw new Error("Upload failed");
      const { url } = await r.json();
      onChange(url);
    } catch {
      alert("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={className}>
      <input ref={inputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleFile} />
      {value ? (
        <div className="relative rounded-lg overflow-hidden border bg-muted">
          <img src={value} alt="Uploaded" className="w-full h-40 object-cover" onError={(e) => { (e.target as HTMLImageElement).src = ""; }} />
          <button
            type="button"
            className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1"
            onClick={() => onChange("")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="w-full border-2 border-dashed border-border rounded-lg h-32 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary hover:border-primary transition-colors"
        >
          {uploading ? (
            <><Loader2 className="h-6 w-6 animate-spin" /><span className="text-sm">Uploading...</span></>
          ) : (
            <><Upload className="h-6 w-6" /><span className="text-sm font-medium">{label}</span><span className="text-xs">JPG, PNG, WebP up to 5MB</span></>
          )}
        </button>
      )}
    </div>
  );
}

export function MultiImageUpload({ values, onChange, label = "Upload Images", maxImages = 10, className }: MultiImageUploadProps) {
  const { token } = useAuth() as any;
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("files", f));
      const r = await fetch(`${BASE()}/api/uploads`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (!r.ok) throw new Error("Upload failed");
      const { urls } = await r.json();
      onChange([...values, ...urls].slice(0, maxImages));
    } catch {
      alert("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function remove(i: number) {
    onChange(values.filter((_, j) => j !== i));
  }

  return (
    <div className={className}>
      <input ref={inputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" multiple className="hidden" onChange={handleFiles} />
      <div className="flex flex-wrap gap-2">
        {values.map((url, i) => (
          <div key={i} className="relative h-20 w-20 rounded-lg overflow-hidden border bg-muted shrink-0">
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button type="button" className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5" onClick={() => remove(i)}>
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {values.length < maxImages && (
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="h-20 w-20 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary hover:border-primary transition-colors shrink-0"
          >
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Upload className="h-5 w-5" /><span className="text-[10px]">{label}</span></>}
          </button>
        )}
      </div>
    </div>
  );
}
