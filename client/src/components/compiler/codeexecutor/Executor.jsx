import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import LeftSidebar from "./LeftSidebar";
import RightCodeEditor from "./RightCodeEditor";
import Footer from "../../Footer";

const Executor = () => {
  const { language = "Java" } = useParams();
  const [selectedLanguage, setSelectedLanguage] = useState(language);

  useEffect(() => setSelectedLanguage(language), [language]);

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex flex-col md:flex-row flex-1">
        <LeftSidebar onLanguageSelect={setSelectedLanguage} />
        <RightCodeEditor selectedLanguage={selectedLanguage} />
      </div>
      <Footer />
    </div>
  );
};

export default Executor;
