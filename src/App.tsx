import { useEffect, useState, useRef } from "react";
import "./App.css";
import { PredictionResult } from "./Type/type";

function App() {
    const [provinces, setProvinces] = useState<string[]>([]);
    const [selectedProvince, setSelectedProvince] = useState<string>("");
    const [file, setFile] = useState<File | null>(null);
    const [result, setResult] = useState<PredictionResult | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [provinceError, setProvinceError] = useState<string | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const [generalError, setGeneralError] = useState<string | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const ProvinceThailand = async () => {
            try {
                const response = await fetch("http://localhost:8000/provinces");
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const data = await response.json();
                console.log("Provinces data:", data); // Debug log
                setProvinces(data);
                setLoading(false);
            } catch (error) {
                console.error("Error fetching provinces:", error); // Debug log
                setGeneralError("ไม่สามารถโหลดจังหวัดมาได้");
                setLoading(false);
            }
        };
        ProvinceThailand();
    }, []);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        setResult(null);
        setProvinceError(null);
        setFileError(null);
        setGeneralError(null);

        let hasError = false;

        if (!selectedProvince) {
            setProvinceError("กรุณาเลือกจังหวัด");
            hasError = true;
        }

        if (!file) {
            setFileError("กรุณาอัปโหลดภาพ");
            hasError = true;
        }

        if (hasError) {
            return;
        }

        const formData = new FormData();
        formData.append("file", file!);
        formData.append("province", selectedProvince);

        try {
            const response = await fetch("http://localhost:8000/predict", {
                method: "POST",
                body: formData,
            });
            const data = await response.json();

            if (data.error) {
                setGeneralError(data.error);
                setResult(data); // เก็บ probabilities
            } else {
                setResult(data);
            }
        } catch {
            setGeneralError("เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์");
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files ? e.target.files[0] : null;
        setFile(selectedFile);

        if (selectedFile) {
            setPreviewUrl(URL.createObjectURL(selectedFile));
        } else {
            setPreviewUrl(null);
        }
    };

    if (loading) {
        return <div>กำลังโหลดรายการจังหวัด...</div>;
    }

    return (
        <>
            <div className="App">
                <h1>ตรวจโรคใบอ้อย</h1>
                <form onSubmit={handleUpload}>
                    <div>
                        <label>กรุณาเลือกจังหวัด</label>
                        <select
                            value={selectedProvince}
                            onChange={(e) => setSelectedProvince(e.target.value)}
                        >
                            <option value="" disabled>
                                -- กรุณาเลือกจังหวัด --
                            </option>
                            {provinces.length > 0 ? (
                                provinces.map((prov, index) => (
                                    <option key={index} value={prov}>
                                        {prov}
                                    </option>
                                ))
                            ) : (
                                <option disabled>ไม่มีจังหวัดให้เลือก</option>
                            )}
                        </select>
                        {provinceError && (
                            <div style={{ color: "red" }}>{provinceError}</div>
                        )}
                    </div>
                    <div>
                        <label>อัปโหลดรูปภาพ</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            ref={fileInputRef}
                        />
                        {fileError && <div style={{ color: "red" }}>{fileError}</div>}
                        {previewUrl && (
                            <div>
                                <img
                                    src={previewUrl}
                                    alt="Preview"
                                    style={{
                                        width: "600px",
                                        height: "400px",
                                        objectFit: "contain",
                                    }}
                                />
                            </div>
                        )}
                    </div>
                    <button type="submit">ส่งข้อมูล</button>
                </form>

                {generalError && (
                    <div
                        style={{
                            color: "red",
                            backgroundColor: "#ffe6e6",
                            padding: "10px",
                            borderRadius: "5px",
                            marginTop: "10px",
                        }}
                    >
                        {generalError}
                    </div>
                )}

                {result && (
                    <div>
                        <h3>ผลลัพธ์</h3>
                        {result.disease ? (
                            <>
                                <p>โรค: {result.disease}</p>
                                <p>ความมั่นใจ: {result.confidence}</p>
                                <p>ระดับความเสี่ยง: {result.risk_level}</p>
                                <p>จังหวัด: {result.province}</p>
                                <p>อุณหภูมิ: {result.temperature} °C</p>
                                <p>ความชื้น: {result.humidity} %</p>
                                <p>ปริมาณน้ำฝน: {result.rainfall} mm</p>
                                <p>เวลาที่ตรวจ: {result.timestamp}</p>
                                {result.gradcam_path && (
                                    <div>
                                        <h4>Grad-CAM Visualization</h4>
                                        <img
                                            src={`http://localhost:8000/${result.gradcam_path}`}
                                            alt="Grad-CAM"
                                            style={{
                                                width: "600px",
                                                height: "400px",
                                                objectFit: "contain",
                                            }}
                                        />
                                    </div>
                                )}
                            </>
                        ) : (
                            <div>
                                <h4>ความน่าจะเป็นของแต่ละคลาส</h4>
                                <ul>
                                    {Object.entries(result.probabilities).map(([disease, prob]) => (
                                        <li key={disease}>
                                            {disease}: {prob}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

export default App;