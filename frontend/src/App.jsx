import { useEffect, useState } from "react";
import { predictWaste } from "./api.js";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const SAMPLE_IMAGES = [
  {
    name: "Rác hữu cơ",
    src: "/samples/organic-waste.svg",
    filename: "anh-mau-huu-co.png",
  },
  {
    name: "Rác tái chế",
    src: "/samples/recyclable-waste.svg",
    filename: "anh-mau-tai-che.png",
  },
];
const WORKSPACE_TABS = [
  { id: "website", label: "Website phân loại rác" },
  {
    id: "api-docs",
    label: "FastAPI Docs",
    url: "http://127.0.0.1:8000/docs",
  },
  {
    id: "api-health",
    label: "API Health",
    url: "http://127.0.0.1:8000/api/health",
  },
];

function App() {
  const [activeTab, setActiveTab] = useState("website");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function chooseFile(nextFile) {
    setResult(null);
    setError("");

    if (!nextFile) return;
    if (!ACCEPTED_TYPES.has(nextFile.type)) {
      setFile(null);
      setError("Chỉ chấp nhận ảnh JPEG, PNG hoặc WEBP.");
      return;
    }
    if (nextFile.size > MAX_FILE_BYTES) {
      setFile(null);
      setError("Ảnh vượt quá giới hạn 10 MB.");
      return;
    }

    setFile(nextFile);
  }

  async function chooseSample(sample) {
    setResult(null);
    setError("");
    try {
      const image = new Image();
      image.src = sample.src;
      await image.decode();

      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Trình duyệt không thể mở ảnh mẫu.");
      }
      context.drawImage(image, 0, 0);

      const png = await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Không thể tạo file ảnh mẫu."));
        }, "image/png");
      });

      chooseFile(new File([png], sample.filename, { type: "image/png" }));
    } catch (sampleError) {
      setError(sampleError.message || "Không thể tải ảnh mẫu.");
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!file || loading) return;

    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await predictWaste(file));
    } catch (requestError) {
      setError(requestError.message || "Không thể kết nối đến máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setFile(null);
    setResult(null);
    setError("");
  }

  return (
    <div className="workspace">
      <nav className="workspace-tabs" role="tablist" aria-label="Các trang dự án">
        {WORKSPACE_TABS.map((tab) => (
          <button
            aria-controls={`panel-${tab.id}`}
            aria-selected={activeTab === tab.id}
            className={`workspace-tab${activeTab === tab.id ? " active" : ""}`}
            id={`tab-${tab.id}`}
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section
        aria-labelledby="tab-website"
        className="workspace-panel"
        hidden={activeTab !== "website"}
        id="panel-website"
        role="tabpanel"
      >
        <main className="page">
          <header className="hero">
            <p className="eyebrow">ĐỒ ÁN NGHIÊN CỨU · DEMO MỐC 1</p>
            <h1>Phân loại rác thông minh</h1>
            <p className="subtitle">
              Tải ảnh để thử luồng giao diện và API. Kết quả hiện tại là dữ liệu
              mô phỏng, chưa phải dự đoán từ mô hình.
            </p>
          </header>

          <section className="card">
            <form onSubmit={submit}>
              <label className="dropzone" htmlFor="image-file">
                <span className="upload-icon" aria-hidden="true">
                  ↑
                </span>
                <strong>Chọn ảnh rác để xem trước</strong>
                <span>JPEG, PNG hoặc WEBP · tối đa 10 MB</span>
                <input
                  id="image-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => chooseFile(event.target.files?.[0])}
                />
              </label>

              <div className="sample-section">
                <p className="sample-heading">Hoặc thử ảnh minh họa</p>
                <div className="sample-grid">
                  {SAMPLE_IMAGES.map((sample) => (
                    <button
                      className="sample-card"
                      key={sample.src}
                      type="button"
                      onClick={() => chooseSample(sample)}
                    >
                      <img src={sample.src} alt="" />
                      <span>Dùng ảnh {sample.name.toLowerCase()}</span>
                    </button>
                  ))}
                </div>
                <small className="sample-note">
                  Hình minh họa tự vẽ để thử giao diện, không phải ảnh dùng để
                  đánh giá mô hình.
                </small>
              </div>

              {previewUrl && (
                <div className="preview">
                  <img src={previewUrl} alt="Ảnh đã chọn để phân loại" />
                  <div className="file-details">
                    <strong>{file.name}</strong>
                    <span>{(file.size / 1024).toFixed(1)} KB</span>
                  </div>
                  <button className="text-button" type="button" onClick={reset}>
                    Bỏ ảnh
                  </button>
                </div>
              )}

              <button
                className="primary-button"
                type="submit"
                disabled={!file || loading}
              >
                {loading ? "Đang gửi ảnh..." : "Phân loại"}
              </button>
            </form>

            {error && (
              <p className="message error" role="alert">
                {error}
              </p>
            )}

            {result && (
              <section className="result" aria-live="polite">
                <span className="mock-tag">KẾT QUẢ MÔ PHỎNG</span>
                <h2>{result.label}</h2>
                <p>Độ tin cậy: {result.confidence}%</p>
                <p>{result.suggestion}</p>
                <small>
                  is_mock: {String(result.is_mock)} — không dùng kết quả này để
                  hướng dẫn xử lý rác thật.
                </small>
              </section>
            )}
          </section>

          <footer>
            Ảnh chỉ được xử lý trong request demo và không được lưu vào thư mục
            dữ liệu của ứng dụng.
          </footer>
        </main>
      </section>

      {WORKSPACE_TABS.filter((tab) => tab.url).map((tab) => (
        <section
          aria-labelledby={`tab-${tab.id}`}
          className="embedded-panel"
          hidden={activeTab !== tab.id}
          id={`panel-${tab.id}`}
          key={tab.id}
          role="tabpanel"
        >
          <header className="embedded-header">
            <h1>{tab.label}</h1>
            <a href={tab.url} rel="noreferrer" target="_blank">
              Mở riêng
            </a>
          </header>
          <iframe loading="lazy" src={tab.url} title={tab.label} />
        </section>
      ))}
    </div>
  );
}

export default App;
