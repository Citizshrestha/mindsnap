import { useState, useEffect, useCallback } from "react";
import ReactPlayer from "react-player";
import { dailyMotivations } from "./dailyMotivations";
import { joyTasks } from "./joyTasks";
import { moodSongs } from "./moodBasedSongs";
import { moodMessages } from "./moodMessages";
import { professions, professionBasedJoy } from "./professionBasedJoy";
import "./MoodMaker.css";

interface Song {
  title: string;
  url: string;
}

const MoodMaker: React.FC = () => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [recommendedSong, setRecommendedSong] = useState<Song | null>(null);
  const [showRecommendation, setShowRecommendation] = useState(false);
  const [moodMessage, setMoodMessage] = useState<string>("");
  const [dailyMotivation, setDailyMotivation] = useState<string>("");
  const [littleJoy, setLittleJoy] = useState<string>("");
  const [showProfessionSelection, setShowProfessionSelection] = useState(false);
  const [selectedProfession, setSelectedProfession] = useState<string | null>(null);

  const userId = "user1"; // Replace with auth user ID if needed
  const storageKey = `moodMakerData_${userId}`;

  /** Select new items randomly */
  const selectNewItems = useCallback(() => {
    let newMotivation, newJoy, newSong;
    const lastData = localStorage.getItem(storageKey);
    const existing = lastData ? JSON.parse(lastData) : {};

    do {
      newMotivation =
        dailyMotivations[Math.floor(Math.random() * dailyMotivations.length)];
    } while (existing.lastMotivation === newMotivation);

    // Check if user has selected a profession
    const savedProfession = localStorage.getItem(`selectedProfession_${userId}`);
    if (savedProfession && professionBasedJoy[savedProfession as keyof typeof professionBasedJoy]) {
      const professionJoys = professionBasedJoy[savedProfession as keyof typeof professionBasedJoy];
      do {
        newJoy = professionJoys[Math.floor(Math.random() * professionJoys.length)];
      } while (existing.lastJoy === newJoy);
    } else {
      do {
        newJoy = joyTasks[Math.floor(Math.random() * joyTasks.length)];
      } while (existing.lastJoy === newJoy);
    }

    do {
      const moods: Array<keyof typeof moodSongs> = ["happy", "sad", "angry"];
      const mood = moods[Math.floor(Math.random() * moods.length)];
      newSong =
        moodSongs[mood][Math.floor(Math.random() * moodSongs[mood].length)];
    } while (existing.lastSong?.title === newSong.title);

    setDailyMotivation(newMotivation);
    setLittleJoy(newJoy);
    setRecommendedSong(newSong);

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        lastMotivation: newMotivation,
        lastJoy: newJoy,
        lastSong: newSong,
        lastUpdate: new Date().getTime(),
      })
    );
  }, [storageKey]);

  /** Load saved or select new on mount */
  useEffect(() => {
    const lastData = localStorage.getItem(storageKey);
    const now = new Date().getTime();
    const oneWeek = 7 * 24 * 60 * 60 * 1000;

    // Load selected profession
    const savedProfession = localStorage.getItem(`selectedProfession_${userId}`);
    setSelectedProfession(savedProfession);

    if (lastData) {
      const { lastMotivation, lastJoy, lastSong, lastUpdate } =
        JSON.parse(lastData);
      if (now - lastUpdate < oneWeek) {
        setDailyMotivation(lastMotivation);
        setLittleJoy(lastJoy);
        setRecommendedSong(lastSong);
      } else {
        selectNewItems();
      }
    } else {
      selectNewItems();
    }
  }, [storageKey, selectNewItems, userId]);

  /** Mood select → show message first, then recommendation */
  const handleMoodSelect = (mood: "happy" | "sad" | "angry") => {
    const message = moodMessages[mood][Math.floor(Math.random() * moodMessages[mood].length)];
    const recommended = moodSongs[mood][Math.floor(Math.random() * moodSongs[mood].length)];
    
    setMoodMessage(message);
    setRecommendedSong(recommended);
    
    // Show message first, then recommendation after 3 seconds
    setTimeout(() => {
      setShowRecommendation(true);
    }, 3000);
  };

  /** Accept/Cancel recommendation */
  const handleRecommendationAction = (action: "play" | "cancel") => {
    if (action === "play" && recommendedSong) {
      handlePlayPause(recommendedSong);
    }
    setShowRecommendation(false);
    setRecommendedSong(null);
    setMoodMessage("");
  };

  /** Play/Pause song */
  const handlePlayPause = (song: Song) => {
    if (currentSong?.title === song.title) {
      setIsPlaying(!isPlaying); // toggle
    } else {
      setCurrentSong(song);
      setIsPlaying(true);
    }
  };

  /** Handle profession selection */
  const handleProfessionSelect = (professionId: string) => {
    setSelectedProfession(professionId);
    localStorage.setItem(`selectedProfession_${userId}`, professionId);
    setShowProfessionSelection(false);
    
    // Generate new joy task based on profession
    const professionJoys = professionBasedJoy[professionId as keyof typeof professionBasedJoy];
    if (professionJoys) {
      const newJoy = professionJoys[Math.floor(Math.random() * professionJoys.length)];
      setLittleJoy(newJoy);
      
      // Update localStorage
      const storageData = localStorage.getItem(storageKey);
      const existing = storageData ? JSON.parse(storageData) : {};
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          ...existing,
          lastJoy: newJoy,
          lastUpdate: new Date().getTime(),
        })
      );
    }
  };

  /** Animation styles for emojis */
  const animationStyle =
    "transition-all duration-300 ease-in-out transform hover:scale-105";

  return (
    <div className="mood-maker w-[320px] mr-5">
      {/* Daily Motivation - Hidden when music is playing */}
      {!isPlaying && (
        <div className="p-4 bg-white rounded-2xl shadow">
          <h3 className="text-xl font-semibold text-black mb-2">
            💡 Daily Motivation
          </h3>
          <p className="text-gray-600 italic">{dailyMotivation}</p>
        </div>
      )}

      {/* Mood Booster */}
      <div className="mt-5 p-4 bg-white rounded-2xl shadow">
        <h3 className="text-xl font-semibold text-pink-600 mb-2">
          Mood Booster
        </h3>
        <p className="text-gray-600">How are you feeling today?</p>
        <div className="flex justify-around mt-2 text-2xl">
          <span
            className={`${animationStyle} cursor-pointer`}
            onClick={() => handleMoodSelect("happy")}
          >
            😊
          </span>
          <span
            className={`${animationStyle} cursor-pointer`}
            onClick={() => handleMoodSelect("sad")}
          >
            😢
          </span>
          <span
            className={`${animationStyle} cursor-pointer`}
            onClick={() => handleMoodSelect("angry")}
          >
            😡
          </span>
        </div>

        {/* Mood Message Display */}
        {moodMessage && !showRecommendation && (
          <div className="mt-3 p-3 bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg text-center animate-fadeIn">
            <p className="text-purple-700 font-medium">{moodMessage}</p>
          </div>
        )}

        {showRecommendation && recommendedSong && (
          <div className="mt-3 p-3 bg-purple-100 rounded-lg text-center animate-fadeIn">
            <p className="text-purple-600 mb-2">
              Your today's chill music is "{recommendedSong.title}". Want to
              listen?
            </p>
            <div className="flex justify-center gap-2">
              <button
                onClick={() => handleRecommendationAction("play")}
                className="bg-purple-600 text-white px-4 py-2 rounded-full hover:bg-purple-700 transition-colors"
              >
                Yes
              </button>
              <button
                onClick={() => handleRecommendationAction("cancel")}
                className="bg-gray-300 text-black px-4 py-2 rounded-full hover:bg-gray-400 transition-colors"
              >
                No
              </button>
            </div>
          </div>
        )}

        <p className="text-gray-600 mt-2 italic">
          "It's okay to pause. Breathe. Reset."
        </p>
      </div>

      {/* Little Joy */}
      {!isPlaying && (
        <div className="mt-5 p-4 bg-white rounded-2xl shadow">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xl font-semibold text-green-600">
              Little Joy of the Day
            </h3>
            <button
              onClick={() => setShowProfessionSelection(true)}
              className="text-sm bg-green-100 text-green-600 px-3 py-1 rounded-full hover:bg-green-200 transition-colors"
            >
              {selectedProfession ? 
                professions.find(p => p.id === selectedProfession)?.icon + " " + professions.find(p => p.id === selectedProfession)?.name
                : "Select Profession"
              }
            </button>
          </div>
          <ul className="text-gray-600 list-disc pl-5">
            <li>{littleJoy}</li>
          </ul>
        </div>
      )}

      {/* Chill Music - Fixed scrollable container */}
      <div className="mt-4 bg-white rounded-2xl shadow text-center overflow-hidden flex flex-col max-h-[500px]">
        <div className="p-4 overflow-y-auto flex-grow">
          <h3 className="text-xl font-semibold text-purple-600 mb-2 sticky top-0 bg-white py-2 z-10">
            🎧 Chill Corner
          </h3>

          {currentSong && (
            <>
              <p className="text-gray-600 mb-2">
                {currentSong.title}
              </p>
              {isPlaying && <span className="ml-2 text-purple-600">▶ Playing</span>}

              {/* ReactPlayer for YouTube or MP3 */}
              <div className="mt-2">
                <ReactPlayer
                  src={currentSong.url}
                  playing={isPlaying}
                  controls={true}
                  volume={volume}
                  width="100%"
                  height="50px"
                />
              </div>

              <button
                onClick={() => handlePlayPause(currentSong)}
                className="mt-1 bg-purple-600 text-white px-4 py-2 rounded-full"
              >
                {isPlaying ? "Pause" : "Play"}
              </button>
            </>
          )}

          {/* Volume Control */}
          <div className="mt-2 pb-2">
            <label htmlFor="volume" className="text-gray-600 mr-2">
              Volume:
            </label>
            <input
              id="volume"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Profession Selection Modal */}
      {showProfessionSelection && (
        <div className="fixed inset-0 bg-transparent flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-800">
                What defines you best?
              </h3>
              <button
                onClick={() => setShowProfessionSelection(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>
            <p className="text-gray-600 mb-4">
              Choose your profession to get personalized joy tasks!
            </p>
            <div className="grid grid-cols-2 gap-3">
              {professions.map((profession) => (
                <button
                  key={profession.id}
                  onClick={() => handleProfessionSelect(profession.id)}
                  className={`p-3 rounded-lg border-2 transition-all text-left hover:bg-green-50 hover:border-green-300 ${
                    selectedProfession === profession.id
                      ? "bg-green-100 border-green-400"
                      : "bg-white border-gray-200"
                  }`}
                >
                  <div className="text-2xl mb-1">{profession.icon}</div>
                  <div className="text-sm font-medium text-gray-800">
                    {profession.name}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MoodMaker;