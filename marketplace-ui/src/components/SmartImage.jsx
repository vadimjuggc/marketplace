import { useState } from 'react';
import { NO_PHOTO } from '../utils/formatters';

export default function SmartImage({
    src,
    alt = '',
    className = '',
    wrapperClassName = '',
    fallback = NO_PHOTO,
    onClick,
    framed = false,
}) {
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);

    const effectiveSrc = failed || !src ? fallback : src;
    const showBackdrop = framed && loaded && effectiveSrc !== fallback;

    return (
        <div
            className={`relative w-full h-full overflow-hidden bg-[#121216] flex items-center justify-center transform-gpu ${framed ? 'listing-photo' : ''} ${wrapperClassName}`}
        >
            {!loaded && (
                <div className="absolute inset-0 bg-gradient-to-br from-zinc-800/70 via-zinc-900 to-zinc-800/50 animate-pulse" />
            )}
            {showBackdrop && (
                <img
                    src={effectiveSrc}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="listing-photo-backdrop"
                />
            )}
            <img
                src={effectiveSrc}
                alt={alt}
                loading="lazy"
                decoding="async"
                onClick={onClick}
                onLoad={() => setLoaded(true)}
                onError={() => {
                    if (effectiveSrc !== fallback) {
                        setFailed(true);
                        return;
                    }
                    setLoaded(true);
                }}
                className={`${framed ? 'listing-photo-image' : ''} ${className} transform-gpu will-change-transform [backface-visibility:hidden] transition-[opacity,transform] duration-300 ease-out ${
                    loaded ? 'opacity-100' : 'opacity-0'
                }`}
            />
        </div>
    );
}
