import { useState } from "react";
import { Heart } from "lucide-react";

const KEY = "closed-eyes-likes";
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};

export const LikeButton = ({ effectId, effectName }) => {
  const [likes, setLikes] = useState(load);
  const [burst, setBurst] = useState(0);
  const liked = likes.includes(effectId);

  const toggle = () => {
    const nextLikes = liked ? likes.filter((id) => id !== effectId) : [...likes, effectId];
    setLikes(nextLikes);
    localStorage.setItem(KEY, JSON.stringify(nextLikes));
    if (!liked) setBurst((b) => b + 1);
  };

  return (
    <div className="like-wrap">
      <button className="btn-like" onClick={toggle} data-liked={liked} data-testid="like-button"
        aria-label={liked ? `Unlike ${effectName}` : `Like ${effectName}`}>
        <Heart size={18} fill={liked ? "currentColor" : "none"} />
        <span>{liked ? "Liked" : "Like"}</span>
      </button>
      {burst > 0 && (
        <div key={burst} className="like-burst" aria-hidden="true">
          {[...Array(7)].map((_, i) => <Heart key={i} size={12} fill="currentColor" style={{ "--i": i }} />)}
        </div>
      )}
    </div>
  );
};
