import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import './UploadPlaylist.css';

export default function UploadPlaylist() {
    const navigate = useNavigate();
    const [error, setError] = useState("");

    const [playlistInfo, setPlaylistInfo] = useState({
        title: "",
        description: "",
    });

    //after uploadVideo component is created the vids will be added here
    const [videos, setVideos] = useState([]);

    function handleInfoChange(e) {
        const {name, value} = e.target;
        setPlaylistInfo({...playlistInfo, [name]: value});
    }

    function handleSubmit(e){
        e.preventDefault();

        if(!playlistInfo.title.trim()){
            setError("Please enter a title for the playlist.");
            return;
        }

        if(videos.length === 0) {
            setError("Please add at least one video to the playlist.");
            return;
        }

        setError("");

        const playlist = {
            ...playlistInfo,
            videos,
        }

        // Temporary until the backend is connected.
        console.log("Playlist ready to upload:", playlist)
    }

    return (
        <form className="upload-form" onSubmit={handleSubmit}>
            <label>Playlist Title</label>
            <input type="text" name="title" value={playlistInfo.title} onChange={handleInfoChange} />

            <label>Playlist Description</label>
            <textarea name="description" value={playlistInfo.description} onChange={handleInfoChange}></textarea>

            <section className="playlist-videos">
                <h2>Videos</h2>

                {/* The UploadVideo component will go here later. */}
                <p>No videos have been added yet.</p>
            </section>

            {error && (
                <p className="upload-error" role="alert">
                {error}
                </p>
            )}


            <div className="upload-buttons">
                <button type="button" onClick={() => navigate(-1)}>Back</button>

                <button type="submit">Upload playlist</button>
            </div>
        </form>
    )
}