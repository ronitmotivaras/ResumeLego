import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';

export default function GoogleAuthButton({ onCredential, text = 'signin_with', errorMessage = 'Google sign-in failed' }) {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(320);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.min(400, Math.floor(el.getBoundingClientRect().width));
      if (next > 0) setWidth(next);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="w-full flex justify-center overflow-hidden">
      <GoogleLogin
        onSuccess={(res) => {
          if (res.credential) onCredential(res.credential);
        }}
        onError={() => toast.error(errorMessage)}
        text={text}
        size="large"
        width={String(width)}
      />
    </div>
  );
}
