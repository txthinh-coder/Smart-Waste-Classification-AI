export async function predictWaste(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/predict", {
    method: "POST",
    body: formData,
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.detail || "Không thể phân tích ảnh.");
  }

  return result;
}
