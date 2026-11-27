import React, { useState, useEffect } from "react";
import { FaPlay } from "react-icons/fa";
import { useParams } from "react-router-dom"; // To access the language from the URL
import axios from "axios";

const welcomeCodes = {
  C: `#include <stdio.h>\nint main() {\n    printf("Welcome to ByteLeep!");\n    return 0;\n}`,
  "C++": `#include <iostream>\nint main() {\n    std::cout << "Welcome to ByteLeep!";\n    return 0;\n}`,
  Java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Welcome to ByteLeep!");\n    }\n}`,
  Python: `print("Welcome to ByteLeep!")`,
  PHP: `<?php\necho "Welcome to ByteLeep!";\n?>`,
  "Web Dev": `<!DOCTYPE html>\n<html>\n<body>\n<h1>Welcome to ByteLeep!</h1>\n</body>\n</html>`,
  "Go-lang": `package main\nimport "fmt"\nfunc main() {\n    fmt.Println("Welcome to ByteLeep!")\n}`,
  Swift: `print("Welcome to ByteLeep!")`,
  Rust: `fn main() {\n    println!("Welcome to ByteLeep!");\n}`,
};

const RightCodeEditor = ({ selectedLanguage }) => {
  const { language } = useParams();
  const [code, setCode] = useState(welcomeCodes[language] || "");
  const [output, setOutput] = useState("");
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const currentLanguage = selectedLanguage || language;

  useEffect(() => {
    setCode(welcomeCodes[currentLanguage] || "");
    setOutput("");
    setShowPreview(false);
  }, [currentLanguage]);

  const handleRun = async () => {
    if (currentLanguage === "Web Dev") {
      setOutput("");
      setShowPreview(true);
      return;
    }

    setShowPreview(false);
    setIsRunning(true);
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/run-code`,
        {
          language: currentLanguage,
          code: code,
          input,
        }
      );
      setOutput(response.data.output || "Program finished with no output.");
    } catch (error) {
      setOutput(
        `Error: ${error.response?.data?.error || "Something went wrong"}`
      );
    } finally {
      setIsRunning(false);
    }
  };

  const extension = {
    C: "c",
    "C++": "cpp",
    Java: "java",
    Python: "py",
    PHP: "php",
    "Web Dev": "html",
    "Go-lang": "go",
    Swift: "swift",
    Rust: "rs",
  }[currentLanguage] || "txt";

  return (
    <div className="flex flex-col md:flex-row flex-1 mt-10 gap-4">
      <div className="w-full md:w-1/2 bg-white shadow-lg rounded-lg overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <span className="text-lg font-semibold">
            Main.{extension}
          </span>
        </div>
        <div className="p-4 flex-1 min-h-[200px] ">
          <textarea
            className="w-full  md:h-full lg:h-full h-[18rem] p-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 "
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Write your code here..."
          ></textarea>
        </div>
        {currentLanguage !== "Web Dev" && (
          <div className="px-4 pb-3">
            <label className="block text-sm font-semibold mb-1" htmlFor="program-input">Program input (stdin)</label>
            <textarea
              id="program-input"
              className="w-full h-20 p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Enter input your program reads, if any"
            />
          </div>
        )}
        <div className="flex justify-end p-4 border-t">
          <button
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center px-4 py-2 text-white bg-blue-500 rounded-lg hover:bg-blue-600 cursor-pointer"
          >
            <FaPlay className="mr-2 " />
            {isRunning ? "Running..." : "Run"}
          </button>
        </div>
      </div>

      <div className="w-full md:w-1/2 bg-white shadow-lg rounded-lg overflow-hidden p-4 flex flex-col min-h-[200px]">
        <div className="mb-4">
          <span className="text-lg font-semibold">Output</span>
        </div>
        <div className="p-4 border rounded-lg h-full overflow-y-auto flex-1">
          {currentLanguage === "Web Dev" && showPreview ? (
            <iframe
              title="Web development preview"
              className="w-full h-full min-h-[280px] bg-white"
              sandbox="allow-scripts"
              srcDoc={code}
            />
          ) : (
            <pre className="whitespace-pre-wrap">{output}</pre>
          )}
        </div>
      </div>
    </div>
  );
};

export default RightCodeEditor;
