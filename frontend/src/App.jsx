import { useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [fields, setFields] = useState([]);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [extractedData, setExtractedData] = useState({});
  const [loading, setLoading] = useState(false);

  const addField = () => {
    setFields([
      ...fields,
      {
        id: Date.now(),
        label: "",
        type: "text",
        required: false,
        options: "",
        value: "",
        confidence: "",
      },
    ]);
  };

  const updateField = (id, key, value) => {
    setFields(
      fields.map((field) =>
        field.id === id ? { ...field, [key]: value } : field
      )
    );
  };

  const removeField = (id) => {
    setFields(fields.filter((field) => field.id !== id));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const allowedTypes = ["application/pdf", "image/png", "image/jpeg"];

    if (!allowedTypes.includes(file.type)) {
      setUploadedFile(null);
      setUploadError("Unsupported file type. Please upload PDF, PNG, JPG, or JPEG.");
      return;
    }

    if (fields.length === 0) {
      setUploadedFile(null);
      setUploadError("Please build the form first before uploading a document.");
      return;
    }

    setUploadedFile(file);
    setUploadError("");
  };

  const extractData = async () => {
    if (!uploadedFile) {
      alert("Please upload a document first.");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append("file", uploadedFile);
    formData.append("schema", JSON.stringify(fields));

    try {
      const response = await axios.post(
        "http://127.0.0.1:8000/extract",
        formData,
        { timeout: 60000 }
      );

      if (response.data.error) {
        alert(response.data.error);
      } else {
        setExtractedData(response.data);

        const updatedFields = fields.map((field) => ({
          ...field,
          value: response.data[field.label]?.value || "",
          confidence: response.data[field.label]?.confidence || "Low",
        }));

        setFields(updatedFields);
        alert("Extraction completed!");
      }
    } catch (error) {
      console.error("Extraction error:", error);
      alert("Extraction failed. Check backend terminal.");
    } finally {
      setLoading(false);
    }
  };

  const saveForm = () => {
    const emptyRequired = fields.filter(
      (field) => field.required && !field.value
    );

    if (emptyRequired.length > 0) {
      alert("Please fill all required fields before saving.");
      return;
    }

    alert("Form Saved Successfully!");
  };

  return (
    <div className="container">
      <h1>AI Powered Form Builder</h1>

      <button onClick={addField}>Add Field</button>

      <h2>Form Builder</h2>

      {fields.map((field) => (
        <div className="field-box" key={field.id}>
          <input
            type="text"
            placeholder="Field Label"
            value={field.label}
            onChange={(e) => updateField(field.id, "label", e.target.value)}
          />

          <select
            value={field.type}
            onChange={(e) => updateField(field.id, "type", e.target.value)}
          >
            <option value="text">Single-line Text</option>
            <option value="textarea">Multi-line Text</option>
            <option value="number">Number</option>
            <option value="date">Date</option>
            <option value="dropdown">Dropdown</option>
            <option value="checkbox">Checkbox</option>
          </select>

          {field.type === "dropdown" && (
            <input
              type="text"
              placeholder="Options separated by comma"
              value={field.options}
              onChange={(e) => updateField(field.id, "options", e.target.value)}
            />
          )}

          <label>
            <input
              type="checkbox"
              checked={field.required}
              onChange={(e) =>
                updateField(field.id, "required", e.target.checked)
              }
            />
            Required
          </label>

          <button onClick={() => removeField(field.id)}>Remove</button>
        </div>
      ))}

      <h2>Document Upload</h2>

      <input
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={handleFileUpload}
      />

      {uploadedFile && (
        <p className="success">Uploaded successfully: {uploadedFile.name}</p>
      )}

      {uploadError && <p className="error">{uploadError}</p>}

      <button onClick={extractData} disabled={loading}>
        {loading ? "Extracting..." : "Extract Data"}
      </button>

      <h2>Live Preview / Review Form</h2>

      <form className="preview-form">
        {fields.map((field) => (
          <div
            className={`preview-field ${
              field.required && !field.value ? "missing-field" : ""
            }`}
            key={field.id}
          >
            <label>
              {field.label || "Untitled Field"}
              {field.required && <span> *</span>}
              {field.required && !field.value && (
                <span className="missing-text"> Missing</span>
              )}
            </label>

            {field.type === "text" && (
              <input
                type="text"
                value={field.value || ""}
                onChange={(e) =>
                  updateField(field.id, "value", e.target.value)
                }
              />
            )}

            {field.type === "textarea" && (
              <textarea
                value={field.value || ""}
                onChange={(e) =>
                  updateField(field.id, "value", e.target.value)
                }
              />
            )}

            {field.type === "number" && (
              <input
                type="number"
                value={field.value || ""}
                onChange={(e) =>
                  updateField(field.id, "value", e.target.value)
                }
              />
            )}

            {field.type === "date" && (
              <input
                type="date"
                value={field.value || ""}
                onChange={(e) =>
                  updateField(field.id, "value", e.target.value)
                }
              />
            )}

            {field.type === "checkbox" && (
              <input
                type="checkbox"
                checked={field.value === true}
                onChange={(e) =>
                  updateField(field.id, "value", e.target.checked)
                }
              />
            )}

            {field.type === "dropdown" && (
              <select
                value={field.value || ""}
                onChange={(e) =>
                  updateField(field.id, "value", e.target.value)
                }
              >
                <option value="">Select</option>
                {field.options.split(",").map((option, index) => (
                  <option key={index} value={option.trim()}>
                    {option.trim()}
                  </option>
                ))}
              </select>
            )}

            {field.confidence && (
              <p className="confidence">Confidence: {field.confidence}</p>
            )}
          </div>
        ))}
      </form>

      <button onClick={saveForm}>Save Form</button>

      {Object.keys(extractedData).length > 0 && (
        <>
          <h2>AI Extracted Data</h2>
          <pre>{JSON.stringify(extractedData, null, 2)}</pre>
        </>
      )}
    </div>
  );
}

export default App;