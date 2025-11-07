import React, { useState, useCallback } from 'react';
import { generateSpeech } from './services/geminiService';
import { decode, decodeAudioData } from './utils/audio';
import Spinner from './components/Spinner';

const PlayIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 mr-2">
        <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.647c1.295.742 1.295 2.545 0 3.286L7.279 20.99c-1.25.717-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
    </svg>
);


function App() {
  const initialText = "volta eyüpsultan'da mega kasım!! Revolt RSX7 sadece doksan dokuz yüz bin dokuz yüz doksan tl. kaçırma! hemen mağazamıza gel";
  const [text, setText] = useState<string>(initialText);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [audioSource, setAudioSource] = useState<AudioBufferSourceNode | null>(null);

  const playAudio = useCallback(async (base64Audio: string) => {
    if (audioSource) {
      audioSource.stop();
    }

    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const audioBytes = decode(base64Audio);
      const audioBuffer = await decodeAudioData(audioBytes, audioContext, 24000, 1);
      
      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);
      
      source.onended = () => {
        setIsPlaying(false);
        setAudioSource(null);
        audioContext.close();
      };

      source.start();
      setIsPlaying(true);
      setAudioSource(source);

    } catch (err) {
      console.error("Error playing audio:", err);
      setError("Could not play the generated audio.");
      setIsPlaying(false);
    }
  }, [audioSource]);

  const handleGenerateAndPlay = async () => {
    if (isLoading || isPlaying) return;

    setIsLoading(true);
    setError(null);

    try {
      const base64Audio = await generateSpeech(text);
      await playAudio(base64Audio);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-2xl bg-slate-800 rounded-2xl shadow-2xl p-6 md:p-8 space-y-6">
        <header className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-cyan-400">Gemini TTS</h1>
          <p className="text-slate-400 mt-2">Convert text to lifelike speech.</p>
        </header>

        <div className="space-y-4">
          <label htmlFor="tts-input" className="block text-sm font-medium text-slate-300">
            Enter text to synthesize
          </label>
          <textarea
            id="tts-input"
            rows={5}
            className="w-full p-3 bg-slate-900 border-2 border-slate-700 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition duration-200 resize-none"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter text here..."
          />
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-300 p-3 rounded-lg text-center">
            <p>{error}</p>
          </div>
        )}

        <div className="flex justify-center">
          <button
            onClick={handleGenerateAndPlay}
            disabled={isLoading || isPlaying || !text.trim()}
            className="flex items-center justify-center w-full md:w-auto px-8 py-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold rounded-full transition-all duration-300 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-cyan-500/50 shadow-lg"
          >
            {isLoading ? (
              <>
                <Spinner />
                <span>Generating...</span>
              </>
            ) : isPlaying ? (
              <span>Playing...</span>
            ) : (
              <>
                <PlayIcon />
                <span>Generate & Play</span>
              </>
            )}
          </button>
        </div>

        {isPlaying && (
            <div className="flex justify-center items-center space-x-2 pt-4">
                <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>
                <span className="text-green-400">Audio is playing</span>
            </div>
        )}
      </div>
       <footer className="text-center mt-8 text-slate-500 text-sm">
        <p>Powered by Google Gemini.</p>
      </footer>
    </div>
  );
}

export default App;
