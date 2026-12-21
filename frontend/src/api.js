export async function predictWaste(file) {
  const formData = new FormData();
  formData.append("file", file);

  let response;
  try {
    response = await fetch("/api/predict", {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error("Không kết nối được API. Hãy chạy .\\run.bat start rồi thử lại.");
  }
  let result;
  try {
    result = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(
        `API chưa sẵn sàng (HTTP ${response.status}). Hãy chạy .\\run.bat start rồi thử lại.`,
      );
    }
    throw new Error("API trả về dữ liệu không hợp lệ.");
  }

  if (!response.ok) {
    throw new Error(result.detail || "Không thể phân tích ảnh.");
  }

  return result;
}
