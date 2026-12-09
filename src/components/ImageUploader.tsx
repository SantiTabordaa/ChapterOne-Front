import React, { useEffect, useRef, useState } from "react";
import "./ImageUploader.css";

interface ImageUploaderProps {
  onImageUpload: (file: File | null) => void;
  initialPreviewUrl?: string | null;
  label?: string;
  accept?: string;
  disabled?: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({
  onImageUpload,
  initialPreviewUrl = null,
  label = "Adjuntar Foto",
  accept = "image/jpeg,image/png,image/webp",
  disabled = false,
}) => {
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalPreview(null);
  }, [initialPreviewUrl]);

  const activePreview = localPreview || initialPreviewUrl || null;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageUpload(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      onImageUpload(null);
      setLocalPreview(null);
    }
  };

  const handleClick = () => {
    if (!disabled) {
      fileInputRef.current?.click();
    }
  };

  return (
    <div
      className={`image-uploader ${disabled ? "image-uploader-disabled" : ""}`}
      onClick={handleClick}
    >
      <input
        type="file"
        accept={accept}
        onChange={handleFileChange}
        ref={fileInputRef}
        disabled={disabled}
        style={{ display: "none" }}
      />
      {activePreview ? (
        <div className="image-preview-wrapper">
          <img src={activePreview} alt="Vista previa" className="image-preview" />
          <span className="image-preview-hint">Hacé clic para cambiar la imagen</span>
        </div>
      ) : (
        <div className="upload-placeholder">
          <span>{label}</span>
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
