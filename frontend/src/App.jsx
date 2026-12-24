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
  { id: "website", label: "Smart-Waste-Classification-AI" },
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
  const [isDragging, setIsDragging] = useState(false);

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
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="status-dot" aria-hidden="true" />
                ĐỒ ÁN NGHIÊN CỨU · BẢN DEMO
              </p>
              <h1>
                Smart-Waste-Classification-AI
                <span>Phân loại rác bắt đầu từ một bức ảnh.</span>
              </h1>
              <p className="subtitle">
                Tải ảnh lên để kiểm thử giao diện và luồng kết nối API của nhóm.
                Kết quả hiện tại vẫn đang ở chế độ mô phỏng.
              </p>
            </div>
            <div className="hero-note">
              <span className="hero-note-icon" aria-hidden="true">
                ✦
              </span>
              <div>
                <strong>Thử nghiệm an toàn</strong>
                <p>Ảnh chỉ được gửi để xử lý trong request demo.</p>
              </div>
            </div>
          </header>

          <div className="content-grid">
            <section className="card">
              <div className="section-heading">
                <div>
                  <p className="section-kicker">BẮT ĐẦU TẠI ĐÂY</p>
                  <h2>Thử phân loại một hình ảnh</h2>
                </div>
                <span className="format-pill">Tối đa 10 MB</span>
              </div>

              <form onSubmit={submit}>
                <label
                  className={`dropzone${isDragging ? " dragging" : ""}`}
                  htmlFor="image-file"
                  onDragLeave={() => setIsDragging(false)}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsDragging(false);
                    chooseFile(event.dataTransfer.files?.[0]);
                  }}
                >
                  <span className="upload-icon" aria-hidden="true">
                    ↑
                  </span>
                  <strong>Kéo thả ảnh vào đây</strong>
                  <span>
                    hoặc <span className="browse-link">chọn ảnh từ thiết bị</span>
                  </span>
                  <small>JPG, PNG hoặc WEBP</small>
                  <input
                    id="image-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      chooseFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>

                <div className="camera-action-row">
                  <label className="camera-button" htmlFor="camera-file">
                    <span className="camera-icon" aria-hidden="true">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                        <circle cx="12" cy="13" r="3" />
                      </svg>
                    </span>
                    <span>Chụp ảnh bằng camera</span>
                  </label>
                  <input
                    className="sr-only-input"
                    id="camera-file"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(event) => {
                      chooseFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </div>

                <div className="sample-section">
                  <div className="sample-heading-row">
                    <p className="sample-heading">Chưa có ảnh? Thử ảnh minh họa</p>
                    <span>2 ảnh mẫu</span>
                  </div>
                  <div className="sample-grid">
                    {SAMPLE_IMAGES.map((sample) => (
                      <button
                        className="sample-card"
                        key={sample.src}
                        type="button"
                        onClick={() => chooseSample(sample)}
                      >
                        <img src={sample.src} alt="" />
                        <span>{sample.name}</span>
                        <span className="sample-arrow" aria-hidden="true">
                          ↗
                        </span>
                      </button>
                    ))}
                  </div>
                  <small className="sample-note">
                    Ảnh minh họa tự vẽ để thử giao diện, không dùng để đánh giá
                    mô hình.
                  </small>
                </div>

                {previewUrl && (
                  <div className="preview">
                    <img src={previewUrl} alt="Ảnh đã chọn để phân loại" />
                    <div className="file-details">
                      <strong>{file.name}</strong>
                      <span>{(file.size / 1024).toFixed(1)} KB · Sẵn sàng gửi</span>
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
                  <span>{loading ? "Đang phân tích ảnh..." : "Phân loại ảnh"}</span>
                  <span aria-hidden="true">{loading ? "…" : "→"}</span>
                </button>
              </form>

              {error && (
                <p className="message error" role="alert">
                  <span className="error-mark" aria-hidden="true">
                    !
                  </span>
                  {error}
                </p>
              )}

              {result && (
                <section
                  className={`result${result.is_mock ? " result-mock" : " result-live"}`}
                  aria-live="polite"
                >
                  <div className="result-heading">
                    <span
                      className={`result-badge${result.is_mock ? " mock" : " live"}`}
                    >
                      <span className="status-dot" aria-hidden="true" />
                      {result.is_mock ? "KẾT QUẢ MÔ PHỎNG" : "KẾT QUẢ TỪ MÔ HÌNH"}
                    </span>
                    <span className="result-check" aria-hidden="true">
                      ✓
                    </span>
                  </div>
                  <h2>{result.label}</h2>
                  <div className="confidence-row">
                    <span>Độ tin cậy</span>
                    <strong>{result.confidence}%</strong>
                  </div>
                  <div
                    className="confidence-track"
                    role="progressbar"
                    aria-label="Độ tin cậy"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-valuenow={result.confidence}
                  >
                    <span style={{ width: `${result.confidence}%` }} />
                  </div>
                  <p>{result.suggestion}</p>
                  {result.is_mock && (
                    <small>
                      Kết quả này chưa được suy luận từ model; không dùng để
                      hướng dẫn xử lý rác thật.
                    </small>
                  )}
                </section>
              )}
            </section>

            <aside className="info-column">
              <section className="info-card status-card">
                <div className="info-card-top">
                  <span className="info-icon" aria-hidden="true">
                    ◈
                  </span>
                  <span className="status-label">
                    <span className="status-dot" aria-hidden="true" />
                    CHẾ ĐỘ MÔ PHỎNG
                  </span>
                </div>
                <h2>Thử nghiệm trước, AI thật sau.</h2>
                <p>
                  API hiện trả kết quả mô phỏng để nhóm kiểm tra luồng giao diện.
                  Model thật sẽ được tích hợp sau.
                </p>
                <div className="mock-disclaimer">
                  <span aria-hidden="true">i</span>
                  Kết quả hiện tại không nhận diện nội dung ảnh.
                </div>
              </section>

              <section className="info-card steps-card">
                <p className="section-kicker">CÁCH DÙNG</p>
                <h2>Ba bước đơn giản</h2>
                <ol className="steps-list">
                  <li>
                    <span>01</span>
                    <div>
                      <strong>Chọn ảnh</strong>
                      <small>Tải ảnh rác từ thiết bị</small>
                    </div>
                  </li>
                  <li>
                    <span>02</span>
                    <div>
                      <strong>Gửi lên API</strong>
                      <small>Ảnh được kiểm tra định dạng</small>
                    </div>
                  </li>
                  <li>
                    <span>03</span>
                    <div>
                      <strong>Xem kết quả</strong>
                      <small>Nhãn và gợi ý xử lý</small>
                    </div>
                  </li>
                </ol>
              </section>
            </aside>
          </div>

          <footer className="page-footer">
            Ảnh được xử lý trong request demo và không lưu vào thư mục dữ liệu
            của ứng dụng.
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
