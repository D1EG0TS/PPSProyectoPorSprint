"use client";

import { useState, useRef } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";

interface UploadZoneProps {
  onUpload: (files: File[]) => Promise<void>;
  accept?: string;
  maxFiles?: number;
  maxSize?: number;
  type: "image" | "document";
  documentType?: string;
  disabled?: boolean;
}

export function UploadZone({
  onUpload,
  accept = "*",
  maxFiles = 5,
  maxSize = 5 * 1024 * 1024,
  type,
  documentType,
  disabled = false,
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (disabled) return;

    const files = Array.from(e.dataTransfer.files);
    await processFiles(files);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    await processFiles(files);
    if (inputRef.current) inputRef.current.value = "";
  };

  const processFiles = async (files: File[]) => {
    setError(null);

    if (files.length > maxFiles) {
      setError(`Máximo ${maxFiles} archivos permitidos`);
      return;
    }

    for (const file of files) {
      if (file.size > maxSize) {
        setError(`El archivo ${file.name} excede el tamaño máximo`);
        return;
      }

      if (type === "image") {
        if (!file.type.startsWith("image/")) {
          setError(`Solo se permiten imágenes`);
          return;
        }
      } else if (type === "document") {
        if (file.type !== "application/pdf") {
          setError(`Solo se permiten documentos PDF`);
          return;
        }
      }
    }

    setUploading(true);
    try {
      await onUpload(files);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir archivos");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          isDragging
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-muted-foreground/50"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={maxFiles > 1}
          onChange={handleFileSelect}
          className="hidden"
          disabled={disabled}
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <Icon name="loader" className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Subiendo archivos...
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Icon
              name={type === "image" ? "package" : "file-text"}
              className="h-8 w-8 text-muted-foreground"
            />
            <div className="text-sm">
              <span className="font-medium text-primary">
                {isDragging ? "Suelta los archivos" : "Arrastra archivos aquí"}
              </span>{" "}
              <span className="text-muted-foreground">
                o haz clic para seleccionar
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {type === "image"
                ? "JPG, PNG, WebP. Máximo 5MB por imagen"
                : "PDF. Máximo 10MB"}
              {maxFiles > 1 && ` • Máximo ${maxFiles} archivos`}
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="p-2 text-sm text-red-500 bg-red-50 rounded">
          {error}
        </div>
      )}
    </div>
  );
}

interface FilePreviewProps {
  url: string;
  name?: string;
  type: "image" | "document";
  onRemove?: () => void;
  showRemove?: boolean;
}

export function FilePreview({
  url,
  name,
  type,
  onRemove,
  showRemove = true,
}: FilePreviewProps) {
  if (type === "image") {
    return (
      <div className="relative group rounded-lg overflow-hidden border">
        <img
          src={url}
          alt={name || "Imagen"}
          className="w-full h-24 object-cover"
        />
        {showRemove && onRemove && (
          <button
            onClick={onRemove}
            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Icon name="x" className="h-3 w-3" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 p-2 border rounded-lg">
      <Icon name="file-text" className="h-5 w-5 text-muted-foreground" />
      <span className="text-sm truncate flex-1">{name || "Documento"}</span>
      {showRemove && onRemove && (
        <button onClick={onRemove} className="text-red-500 hover:text-red-700">
          <Icon name="x" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
