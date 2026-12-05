import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import UploadVideo from './UploadVideo';
import './UploadPlaylist.css';

//temporary storage
import {mockPlaylists} from '../mockData/mockPlaylists';

export default function UploadPlaylist() {
    const navigate = useNavigate();
    const [error, setError] = useState("");

    const [playlistInfo, setPlaylistInfo] = useState({
        title: "",
        description: "",
    });

    //after uploadVideo component is created the vids will be added here
    const [videos, setVideos] = useState([]);

    //function to handle changes in the playlist title and description
    function handleInfoChange(e) {
        const {name, value} = e.target;
        setPlaylistInfo({...playlistInfo, [name]: value});
    }

    //function to handle form submission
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
        mockPlaylists.push({
            id: mockPlaylists.length + 1,
            title: playlist.title,
            description: playlist.description,
            //yoputube video thumbnail of first video in playlist
            imageUrl: `https://img.youtube.com/vi/${playlist.videos[0].youtubeVideoId}/0.jpg`,
        });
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
            <label>Playlist Title</label>
            <input type="text" name="title" value={playlistInfo.title} onChange={handleInfoChange} />

            <label>Playlist Description</label>
            <textarea name="description" value={playlistInfo.description} onChange={handleInfoChange}></textarea>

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
                            <button type="button" onClick={() => handleRemoveVideo(video.youtubeVideoId)}>Remove</button>
                        </div>
                    </div>
                ))}
    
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