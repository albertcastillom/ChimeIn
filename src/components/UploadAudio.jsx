import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom" // NEW
import "./UploadAudio.css"

// List of musical keys for the dropdown. Lives outside the component
// because it never changes, so React doesn't need to rebuild it each render.
const KEYS = [
  "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B",
  "Cm", "C#m", "Dm", "D#m", "Em", "Fm", "F#m", "Gm", "G#m", "Am", "A#m", "Bm",
]

export default function UploadAudio() {
  const navigate = useNavigate() // NEW: lets code change the page
  const [error, setError] = useState("") // NEW: message shown when something is missing
  const [audioFile, setAudioFile] = useState(null)

  // The chosen cover image, and a temporary URL so the browser can show it
  const [coverFile, setCoverFile] = useState(null)

  const [songInfo, setSongInfo] = useState({
    title: "",
    artist: "",
    description: "",
    // Producer fields
    software: "",
    instruments: "",
    plugins: "",
    bpm: "",
    musicalKey: "",
    lyrics: "",
  })

  function handleAudioChange(e) {
    setAudioFile(e.target.files[0])
  }

  // Calculate the preview URL from coverFile; only recalculates when coverFile changes
  const coverPreview = useMemo(
    () => (coverFile ? URL.createObjectURL(coverFile) : ""),
    [coverFile]
  )

  // Cleanup only: free the old URL when it changes or the page closes
  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview)
    }
  }, [coverPreview])

  function handleInfoChange(e) {
    const { name, value } = e.target
    setSongInfo({ ...songInfo, [name]: value })
  }

  // NEW: runs when the Upload song button is pressed
  function handleSubmit(e) {
    e.preventDefault() // stop the browser from reloading the page
    if (!audioFile || !songInfo.title.trim() || !songInfo.artist.trim()) {
      setError("Please choose an audio file and enter a title and artist.")
      return
    }
    setError("")
    // No backend yet, so just log what would be sent
    console.log("Uploading:", { audioFile, coverFile, ...songInfo })
    alert(`"${songInfo.title}" is ready to upload!`)
  }

  return (
    <form className="upload-form" onSubmit={handleSubmit}>
      <label>
        Audio file
        <input type="file" accept="audio/*" onChange={handleAudioChange} />
      </label>
      {audioFile && <p>Ready to upload: {audioFile.name}</p>}

      {/* Optional cover art with a preview */}
      <label>
        Cover art (optional)
        <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files[0])} />
      </label>
      {coverPreview && (
        <img src={coverPreview} alt="Cover preview" width="150" height="150" style={{ objectFit: "cover" }} />
      )}

      <label>
        Song title
        <input name="title" value={songInfo.title} onChange={handleInfoChange} />
      </label>

      <label>
        Artist
        <input name="artist" value={songInfo.artist} onChange={handleInfoChange} />
      </label>

      <label>
        Description
        <textarea name="description" value={songInfo.description} onChange={handleInfoChange} />
      </label>

      {/* Optional producer info, grouped in a fieldset */}
      <fieldset>
        <legend>Production info (optional)</legend>

        <label>
          Software / DAW
          <input name="software" placeholder="e.g. FL Studio" value={songInfo.software} onChange={handleInfoChange} />
        </label>

        <label>
          Instruments
          <input name="instruments" placeholder="e.g. guitar, 808, piano" value={songInfo.instruments} onChange={handleInfoChange} />
        </label>

        <label>
          Plugins
          <input name="plugins" placeholder="e.g. Serum, Ozone" value={songInfo.plugins} onChange={handleInfoChange} />
        </label>

        <label>
          BPM
          <input type="number" name="bpm" min="20" max="300" value={songInfo.bpm} onChange={handleInfoChange} />
        </label>

        <label>
          Key
          <select name="musicalKey" value={songInfo.musicalKey} onChange={handleInfoChange}>
            <option value="">Choose a key</option>
            {KEYS.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </label>

        <label>
          Lyrics
          <textarea name="lyrics" rows="6" value={songInfo.lyrics} onChange={handleInfoChange} />
        </label>
      </fieldset>

      {/* NEW: error message and buttons (the gray debug box is gone) */}
      {error && <p className="upload-error" style={{ color: "red" }}>{error}</p>}
      <div className="upload-buttons">
        <button type="button" onClick={() => navigate(-1)}>Back</button>
        <button type="submit">Upload song</button>
      </div>
    </form>
  )
}
