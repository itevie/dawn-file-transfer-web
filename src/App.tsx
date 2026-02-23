import { useState } from "react";
import {
  showConfirmModel,
  showErrorAlert,
  showLoadingAlert,
} from "./dawn-ui/components/AlertManager";
import Column from "./dawn-ui/components/Column";
import Container from "./dawn-ui/components/Container";
import IconButton from "./dawn-ui/components/IconButton";
import Navbar from "./dawn-ui/components/Navbar";
import Page from "./dawn-ui/components/Page";
import Row from "./dawn-ui/components/Row";
import Words, { TextType } from "./dawn-ui/components/Words";
import Button from "./dawn-ui/components/Button";

const baseUrl = "http://localhost:8001";

interface DawnFile {
  id: string;
  file_name: string;
  mime_type: string;
  size: number;
  added_at: string;
}

function App() {
  const [uploadResponse, setUploadResponse] = useState<UploadResponse | null>(
    null,
  );
  const [fileDetails, setFileDetails] = useState<{
    code: string;
    file: DawnFile;
  } | null>(null);

  async function upload() {
    const progress = showLoadingAlert();
    const result = await selectAndUploadFile(undefined, (percent) => {
      progress.progress(percent);
    });
    progress.stop();
    setUploadResponse(result);
  }

  async function fetchFile(code: string) {
    const result = await fetch(`${baseUrl}/files?code=${code}`);
    const json = await result.json();

    if (result.status !== 200) {
      showErrorAlert("Failed to fetch file: " + json?.message);
      return;
    }

    setFileDetails({ file: json.file as DawnFile, code });
    console.log(json);
  }

  return (
    <>
      <Navbar noPage={true} title="Syrenity" breadcrumb>
        <Row></Row>
      </Navbar>
      <Page>
        <Row>
          <Container>
            <Column>
              <Words type={TextType.Heading}>Send</Words>
              {!uploadResponse ? (
                <>
                  <Words>Pick a file to send...</Words>
                  <IconButton
                    onClick={upload}
                    big
                    text={"Pick File..."}
                    icon="add"
                  />
                </>
              ) : (
                <>
                  <Words>
                    File Uploaded! Give this code to someone, or make a link.
                  </Words>
                  <Words type={TextType.Small}>
                    {uploadResponse.file_name}
                  </Words>
                  <input
                    value={uploadResponse.access_code}
                    readOnly={true}
                    style={{
                      width: "100%",
                      padding: "26px",
                      boxSizing: "border-box",
                      fontSize: "32px",
                      textAlign: "center",
                    }}
                  />
                  <Button big>Make Link</Button>
                </>
              )}
            </Column>
          </Container>
          <Container>
            <Column>
              <Words type={TextType.Heading}>Receive</Words>
              {!fileDetails ? (
                <>
                  <Words>Enter code to download...</Words>
                  <input
                    maxLength={6}
                    minLength={6}
                    onChange={(result) => {
                      if (result.target.value.length != 6) return;
                      fetchFile(result.target.value);
                    }}
                    style={{
                      width: "100%",
                      marginTop: "10px",
                      padding: "26px",
                      boxSizing: "border-box",
                      fontSize: "32px",
                      textAlign: "center",
                    }}
                  />
                </>
              ) : (
                <>
                  <Words>Here is your file!</Words>
                  <Column util={["no-gap"]}>
                    <Words>{fileDetails.file.file_name}</Words>
                    <Words type={TextType.Small}>
                      {formatBytesBinary(fileDetails.file.size)} (
                      {fileDetails.file.mime_type})
                    </Words>
                  </Column>
                  <Button
                    onClick={() => {
                      const redirect = () => {
                        window.location.href = `${baseUrl}/download?code=${fileDetails.code}`;
                      };

                      if (
                        !fileDetails.file.mime_type.startsWith("application/")
                      )
                        return redirect();

                      showConfirmModel(
                        `This file is executable (${fileDetails.file.mime_type}) and has not been checked, are you sure you want to download this?`,
                        () => redirect,
                      );
                    }}
                    big
                  >
                    Download
                  </Button>
                </>
              )}
            </Column>
          </Container>
        </Row>
      </Page>
    </>
  );
}

export default App;

interface UploadResponse {
  access_code: string;
  file_name: string;
  size: number;
}

async function selectAndUploadFile(
  filter?: string,
  onProgress?: (percent: number) => void,
): Promise<UploadResponse | null> {
  const input = document.createElement("input");
  input.type = "file";
  if (filter) input.accept = filter;

  return new Promise((resolve, reject) => {
    input.onchange = () => {
      if (!input.files?.[0]) {
        resolve(null);
        return;
      }

      const file = input.files[0];
      const formData = new FormData();
      formData.append("files", file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${baseUrl}/upload`);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          reject(new Error("Upload failed"));
        }
      };

      xhr.onerror = () => reject(new Error("Network error"));

      xhr.send(formData);
    };

    input.click();
  });
}

function formatBytesBinary(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 B";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KiB", "MiB", "GiB", "TiB", "PiB", "EiB"];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
