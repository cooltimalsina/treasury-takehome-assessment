const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/jpg", "application/pdf"];

export function validateUploadFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return "File must be PNG, JPG, JPEG, or PDF";
  }
  if (file.size > MAX_BYTES) {
    return "File must be 10MB or smaller";
  }
  return null;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
