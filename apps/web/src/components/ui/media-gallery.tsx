"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";

interface ImageGalleryProps {
  images: string[];
  primaryImage?: string;
  onDelete?: (url: string) => Promise<void>;
  onSetPrimary?: (url: string) => Promise<void>;
  readonly?: boolean;
}

export function ImageGallery({
  images,
  primaryImage,
  onDelete,
  onSetPrimary,
  readonly = false,
}: ImageGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
        <Icon name="image" className="h-8 w-8 mx-auto mb-2" />
        <p>No hay imágenes</p>
      </div>
    );
  }

  const openLightbox = (index: number) => {
    setSelectedIndex(index);
    setLightboxOpen(true);
  };

  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
        {images.map((url, index) => (
          <div
            key={url}
            className={`relative group cursor-pointer rounded-lg overflow-hidden border-2 ${
              url === primaryImage ? "border-primary" : "border-transparent"
            }`}
            onClick={() => openLightbox(index)}
          >
            <img
              src={url}
              alt={`Imagen ${index + 1}`}
              className="w-full h-20 object-cover"
            />
            {url === primaryImage && (
              <div className="absolute top-1 left-1 bg-primary text-white text-xs px-1 rounded">
                Principal
              </div>
            )}
            {!readonly && (onDelete || onSetPrimary) && (
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1 transition-opacity">
                {!readonly && onSetPrimary && url !== primaryImage && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetPrimary(url);
                    }}
                    className="p-1 bg-white rounded text-xs"
                    title="Imagen principal"
                  >
                    <Icon name="star" className="h-3 w-3" />
                  </button>
                )}
                {!readonly && onDelete && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(url);
                    }}
                    className="p-1 bg-red-500 text-white rounded"
                    title="Eliminar"
                  >
                    <Icon name="x" className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            className="absolute top-4 right-4 text-white p-2"
            onClick={() => setLightboxOpen(false)}
          >
            <Icon name="x" className="h-8 w-8" />
          </button>

          <button
            className="absolute left-4 text-white p-2"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIndex(
                (selectedIndex - 1 + images.length) % images.length,
              );
            }}
          >
            <Icon name="chevron-right" className="h-8 w-8 rotate-180" />
          </button>

          <img
            src={images[selectedIndex]}
            alt={`Imagen ${selectedIndex + 1}`}
            className="max-h-[80vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          <button
            className="absolute right-4 text-white p-2"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIndex((selectedIndex + 1) % images.length);
            }}
          >
            <Icon name="chevron-right" className="h-8 w-8" />
          </button>

          <div className="absolute bottom-4 text-white text-sm">
            {selectedIndex + 1} / {images.length}
          </div>
        </div>
      )}
    </>
  );
}

interface DocumentListProps {
  documents: Array<{
    type: string;
    name: string;
    url: string;
  }>;
  onDelete?: (url: string) => Promise<void>;
  readonly?: boolean;
}

const DOC_TYPE_LABELS: Record<string, string> = {
  ficha: "Ficha Técnica",
  manual: "Manual",
  garantia: "Garantía",
  other: "Otro",
};

export function DocumentList({
  documents,
  onDelete,
  readonly = false,
}: DocumentListProps) {
  const [expandedType, setExpandedType] = useState<string | null>("ficha");

  if (!documents || documents.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
        <Icon name="file-text" className="h-8 w-8 mx-auto mb-2" />
        <p>No hay documentos</p>
      </div>
    );
  }

  const groupedDocs = documents.reduce(
    (acc, doc) => {
      const type = doc.type || "other";
      if (!acc[type]) acc[type] = [];
      acc[type].push(doc);
      return acc;
    },
    {} as Record<string, typeof documents>,
  );

  return (
    <div className="space-y-2">
      {Object.entries(groupedDocs).map(([type, docs]) => (
        <div key={type} className="border rounded-lg overflow-hidden">
          <button
            className="w-full flex items-center justify-between p-3 bg-muted/50 hover:bg-muted"
            onClick={() => setExpandedType(expandedType === type ? null : type)}
          >
            <span className="font-medium">
              {DOC_TYPE_LABELS[type] || "Otro"}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {docs.length} archivo(s)
              </span>
              <Icon
                name="chevron-right"
                className={`h-4 w-4 transition-transform ${expandedType === type ? "rotate-90" : ""}`}
              />
            </div>
          </button>

          {expandedType === type && (
            <div className="p-3 space-y-2">
              {docs.map((doc) => (
                <div
                  key={doc.url}
                  className="flex items-center justify-between p-2 border rounded"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Icon
                      name="file-text"
                      className="h-4 w-4 text-muted-foreground flex-shrink-0"
                    />
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm truncate hover:underline"
                    >
                      {doc.name}
                    </a>
                  </div>
                  {!readonly && onDelete && (
                    <button
                      onClick={() => onDelete(doc.url)}
                      className="p-1 text-red-500 hover:bg-red-50 rounded"
                    >
                      <Icon name="x" className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
