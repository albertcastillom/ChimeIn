import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {supabase} from '../supabase.js';
import UploadVideo from './UploadVideo';
import './UploadPlaylist.css';

export default function UploadPlaylist() {
    const navigate = useNavigate();
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [playlistInfo, setPlaylistInfo] = useState({
        title: "",
        description: "",
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    //after uploadVideo component is created the vids will be added here
    const [videos, setVideos] = useState([]);

    //function to handle changes in the playlist title and description
    function handleInfoChange(e) {
        const {name, value} = e.target;
        setPlaylistInfo({...playlistInfo, [name]: value});
    }

    //function to handle form submission
    async function handleSubmit(e){
        e.preventDefault();
        if (isSubmitting) return;
        setMessage("");

        if(!playlistInfo.title.trim()){
            setError("Please enter a title for the playlist.");
            return;
        }

        if(videos.length === 0) {
            setError("Please add at least one video to the playlist.");
            return;
        }

        setError("");
        setIsSubmitting(true);

        const playlistPayload = {
            title: playlistInfo.title.trim(),
            description: playlistInfo.description.trim(),
            imageUrl: videos[0].thumbnailUrl || `https://img.youtube.com/vi/${videos[0].youtubeVideoId}/0.jpg`,
            videos: videos.map((video) => ({
                youtubeVideoId: video.youtubeVideoId,
                title: video.title,
                channelTitle: video.channelTitle,
                thumbnailUrl: video.thumbnailUrl,
            })),
        };

        try {
            if (!supabase) throw new Error("Sign-in is currently unavailable.");
            const { data: { session }, error } = await supabase.auth.getSession();
            if (error || !session) throw new Error("Sign in with Google on My Account before saving a playlist.");

            const response = await fetch("/api/playlists", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${session.access_token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(playlistPayload),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to create playlist");
            }

            setPlaylistInfo({ title: "", description: "" });
            setVideos([]);
            setMessage("Playlist saved.");
        } catch (error) {
            setError(error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    //function to handle adding a video to the playlist
    function handleAddVideo(video) {
        setVideos((currentVideos) => {
            const alreadyAdded = currentVideos.some(
            (currentVideo) =>
                currentVideo.youtubeVideoId === video.youtubeVideoId
            )

            if (alreadyAdded) {
            return currentVideos
            }

            return [...currentVideos, video]
        })
    }

    //function to handle removing a video from the playlist
    function handleRemoveVideo(videoId) {
        setVideos((currentVideos) =>
            currentVideos.filter(
                (video) => video.youtubeVideoId !== videoId
            )
        )
    }

    return (
        <form className="upload-form" onSubmit={handleSubmit}>
            <label htmlFor="playlist-title">Playlist Title</label>
            <input id="playlist-title" type="text" name="title" value={playlistInfo.title} onChange={handleInfoChange} />

            <label htmlFor="playlist-description">Playlist Description</label>
            <textarea id="playlist-description" name="description" rows="3" value={playlistInfo.description} onChange={handleInfoChange}></textarea>

            <UploadVideo onAddVideo={handleAddVideo} addedVideoIds={videos.map(video => video.youtubeVideoId)} />

            <section className="playlist-videos">
                <h2>Videos</h2>

                {videos.length === 0 && <p>No videos added yet. Use the search above to add videos to your playlist.</p>}

                {videos.map((video) => (
                    <div key={video.youtubeVideoId} className="playlist-video">
                        <div className="playlist-video-player">
                            <iframe
                                width="200"
                                height="113"
                                src={`https://www.youtube.com/embed/${video.youtubeVideoId}`}
                                title={video.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            ></iframe>
                        </div>
                        <div className="playlist-video-info">
                            <h3>{video.title}</h3>
                            <p>{video.channelTitle}</p>
                            <button className="header-btn" type="button" onClick={() => handleRemoveVideo(video.youtubeVideoId)}>Remove</button>
                        </div>
                    </div>
                ))}
    
            </section>

            {error && (
                <p className="upload-error" role="alert">
                {error}
                </p>
            )}
            {message && <p role="status">{message}</p>}


            <div className="upload-buttons">
                <button className="header-btn" type="button" onClick={() => navigate(-1)}>Back</button>

                <button className="header-btn" type="submit" disabled={isSubmitting}>{isSubmitting ? "Uploading..." : "Upload playlist"}</button>
            </div>
        </form>
    )
}
