import React, { useEffect, useState, useRef } from 'react';
import { getImagePath, SEGDATOS_VEINTENAS, SEGDATOS_VEINTENASCaso, describirArcoInteractivo, numberM, signos, trecenas } from '../funtions/funtions';
import { useTheme } from '../../context/ThemeContext';
const CalendarioGiratorio = ({ tonalliDiaMeza, veintenaMeza, trecenaMeza, ritualDay, tonalliDia, veintenaCaso, trecenaCaso, tipo = 'meza' }) => {
    const isCaso = tipo === 'caso';
    const activeTonalli = isCaso ? tonalliDia : tonalliDiaMeza;
    const activeVeintena = isCaso ? (veintenaCaso ? veintenaCaso.veintena : null) : veintenaMeza;
    const activeTrecena = isCaso ? trecenaCaso : trecenaMeza;
    const activeRitualDay = isCaso ? (veintenaCaso ? veintenaCaso.dia : null) : ritualDay;
    const [isSpinning, setIsSpinning] = useState(true);
    const { theme } = useTheme();
    const isDark = theme === 'dark';
    useEffect(() => {
        if (!isCaso) {
            if (tonalliDiaMeza && veintenaMeza && ritualDay) {
                setIsSpinning(false);
            } else {
                setIsSpinning(true);
            }
        } else {
            if (tonalliDia && veintenaCaso && veintenaCaso.veintena && veintenaCaso.dia) {
                setIsSpinning(false);
            } else {
                setIsSpinning(true);
            }
        }
    }, [isCaso, tonalliDiaMeza, veintenaMeza, ritualDay, tonalliDia, veintenaCaso]);
    const [scale, setScale] = useState(1);
    const containerRef = useRef(null);
    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current) {
                const width = containerRef.current.offsetWidth;
                const newScale = Math.min(width / 550, 1);
                setScale(newScale);
            }
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);
    const angle365 = 0;
    const angleVeintenas = 0;
    const angleTrecenas = 0;
    const numeroT = isCaso
        ? (tonalliDia ? tonalliDia.numero.español : "1")
        : (tonalliDiaMeza ? tonalliDiaMeza.numeroT.español : "1");
    const numeroIndex = numberM.indexOf(numeroT);
    const angle13 = activeTonalli ? 352.5 + (numeroIndex * (360 / 13)) : 0;
    const signoName = isCaso
        ? (tonalliDia ? tonalliDia.simbolo.español : "Caimán")
        : (tonalliDiaMeza ? tonalliDiaMeza.signoT.español : "Caimán");
    const signoIndex = signos.indexOf(signoName);
    const angle20 = activeTonalli ? 364.5 - (signoIndex * (360 / 20)) : 0;
    const signImageSrc = isCaso
        ? (tonalliDia ? tonalliDia.symbolImage : null)
        : (tonalliDiaMeza ? tonalliDiaMeza.signTonalImage : null);
    const numberImageSrc = isCaso
        ? (tonalliDia ? tonalliDia.numberImage : null)
        : (tonalliDiaMeza ? tonalliDiaMeza.numberTonalImage : null);
    const centroSVG = 500;
    const desfasamientoVeintenas = 106.5;
    const desfasamientoDias = 107;
    const desfasamientoTrecenas = 107;
    return (
        <div ref={containerRef} className="calendar-visual-container mt-4 p-2 p-md-4 rounded-5" style={{
            background: isDark ? '#1E293B' : '#FFFFFF',
            boxShadow: isDark ? '#1E293B' : '#FFFFFF',
            border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.5s ease',
            position: 'relative',
            width: '100%',
            maxWidth: '600px',
            margin: '0 auto',
            overflow: 'hidden',
            minHeight: `${560 * scale}px`
        }}>
            {!isSpinning && (
                <h5 className="fw-bold mb-3" style={{ color: 'gold', zIndex: 20, textAlign: 'center' }}>
                    {isCaso ? 'Correlación de Caso' : 'Correlación de Meza'}
                </h5>
            )}
            <div style={{
                transform: `scale(${scale})`,
                transformOrigin: 'top center',
                width: '500px',
                height: '500px',
                position: 'relative',
                transition: 'transform 0.3s ease'
            }}>
                <div className="gears-container" style={{
                    position: 'absolute',
                    width: '100%',
                    height: '100%',
                    zIndex: 0,
                    perspective: '1000px'
                }}>
                    <div className="gear-wrapper" style={{
                        position: 'absolute',
                        width: '270px',
                        height: '270px',
                        top: '44.1%',
                        left: '65.6%',
                        transform: 'translate(-50%, -50%)'
                    }}>
                        <div className={`gear gear-20-visual ${isSpinning ? 'spinning-left' : ''}`} style={{
                            width: '100%',
                            height: '100%',
                            transform: isSpinning ? '' : `rotate(${angle20}deg)`,
                            transition: 'transform 2.8s cubic-bezier(0.19, 1, 0.22, 1)',
                            position: 'relative'
                        }}>
                            <img src={getImagePath('engrane20-002-02.png')} alt="Gear 20" style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'contain',
                                opacity: 0.85
                            }} />
                        </div>
                        {!isSpinning && activeTonalli && signImageSrc && (
                            <div className="gear-center" style={{
                                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                                width: '72px', height: '72px', backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                borderRadius: '50%', border: isDark ? '1px solid rgba(255,215,0,0.5)' : '1px solid rgba(255,215,0,0.5)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10
                            }}>
                                <img src={signImageSrc} alt="Sign" style={{ width: '85%' }} />
                            </div>
                        )}
                    </div>
                    <div className="gear-wrapper" style={{
                        position: 'absolute',
                        width: '175.5px',
                        height: '175.5px',
                        top: '66.7%',
                        left: '31.9%',
                        transform: 'translate(-50%, -50%)'
                    }}>
                        <div className={`gear gear-13-visual ${isSpinning ? 'spinning-right' : ''}`} style={{
                            width: '100%',
                            height: '100%',
                            transform: isSpinning ? '' : `rotate(${angle13}deg)`,
                            transition: 'transform 2.5s cubic-bezier(0.19, 1, 0.22, 1)',
                            position: 'relative'
                        }}>
                            <img src={getImagePath('engrane13-002-02.png')} alt="Gear 13" style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'contain',
                                opacity: 0.85
                            }} />
                        </div>
                        {!isSpinning && activeTonalli && numberImageSrc && (
                            <div className="gear-center" style={{
                                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                                width: '58.5px', height: '58.5px', backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                borderRadius: '50%', border: isDark ? '1px solid rgba(255,215,0,0.5)' : '1px solid rgba(255,215,0,0.5)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10
                            }}>
                                <img src={numberImageSrc} alt="Num" style={{ width: '85%' }} />
                            </div>
                        )}
                    </div>
                </div>
                <div className="calendar-rings-wrapper" style={{
                    position: 'relative',
                    width: '500px',
                    height: '500px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 5
                }}>
                    <div style={{
                        position: 'absolute', width: '380px', height: '380px',
                        background: 'radial-gradient(circle, rgba(255, 215, 0, 0.1) 0%, transparent 70%)',
                        zIndex: 1
                    }}></div>
                    <div className={`ring ring-365 ${isSpinning ? 'spinning-right' : ''}`} style={{
                        position: 'absolute', width: '100%', height: '100%',
                        transform: isSpinning ? '' : `rotate(${angle365}deg)`,
                        transition: 'transform 3s cubic-bezier(0.23, 1, 0.32, 1)',
                        zIndex: 2
                    }}>
                        <img src={getImagePath('365-02.png')} alt="Ciclo 365" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        <svg className="position-absolute top-0 start-0 w-100 h-100" viewBox="0 0 1000 1000" style={{ pointerEvents: 'none' }}>
                            <g>
                                {Array.from({ length: 365 }).map((_, index) => {
                                    const diaNumero = index + 1;
                                    const amplitudDia = 360 / 365;
                                    const anguloInicio = desfasamientoDias + (index * amplitudDia);
                                    const anguloFin = anguloInicio + amplitudDia;
                                    const pathData = describirArcoInteractivo(centroSVG, centroSVG, 460, 500, anguloInicio, anguloFin);
                                    const esDiaActivo = !isSpinning && Number(activeRitualDay) === diaNumero;
                                    return (
                                        <path
                                            key={`dia-${diaNumero}`}
                                            d={pathData}
                                            fill={esDiaActivo ? '#ebcc05de' : 'transparent'}
                                            opacity={esDiaActivo ? '1' : '0'}
                                            style={{
                                                mixBlendMode: 'hard-light',
                                                transition: 'opacity 0.3s ease, fill 0.3s ease'
                                            }}
                                        />
                                    );
                                })}
                            </g>
                        </svg>
                    </div>
                    <div className={`ring ring-veintenas ${isSpinning ? 'spinning-left' : ''}`} style={{
                        position: 'absolute', width: '90%', height: '90%',
                        transform: isSpinning ? '' : `rotate(${angleVeintenas}deg)`,
                        transition: 'transform 3.5s cubic-bezier(0.23, 1, 0.32, 1)',
                        zIndex: 3
                    }}>
                        <img src={getImagePath(isCaso ? 'veintenas-03.png' : 'veintenas-02.png')} alt="Veintenas" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        <svg className="position-absolute top-0 start-0 w-100 h-100" viewBox="0 0 1000 1000" style={{ pointerEvents: 'none' }}>
                            <g>
                                {(() => {
                                    let anguloAcum = desfasamientoVeintenas;
                                    const datosVeintenas = isCaso ? SEGDATOS_VEINTENASCaso : SEGDATOS_VEINTENAS;
                                    return datosVeintenas.map((seg) => {
                                        const deltaAngulo = (seg.dias / 365) * 360;
                                        const anguloInicio = anguloAcum;
                                        const anguloFin = anguloAcum + deltaAngulo;
                                        anguloAcum = anguloFin;
                                        const pathData = describirArcoInteractivo(centroSVG, centroSVG, 455, 500, anguloInicio, anguloFin);
                                        const esVeintenaActiva = !isSpinning && activeVeintena === seg.id;
                                        return (
                                            <path
                                                key={`veintena-${seg.id}`}
                                                d={pathData}
                                                fill={esVeintenaActiva ? '#ebcc05de' : 'transparent'}
                                                opacity={esVeintenaActiva ? '1' : '0'}
                                                style={{
                                                    mixBlendMode: 'hard-light',
                                                    transition: 'opacity 0.3s ease, fill 0.3s ease'
                                                }}
                                            />
                                        );
                                    });
                                })()}
                            </g>
                        </svg>
                    </div>
                    <div className={`ring ring-trecenas ${isSpinning ? 'spinning-right' : ''}`} style={{
                        position: 'absolute', width: '81%', height: '81%',
                        transform: isSpinning ? '' : `rotate(${angleTrecenas}deg)`,
                        transition: 'transform 3.5s cubic-bezier(0.23, 1, 0.32, 1)',
                        zIndex: 4
                    }}>
                        <img src={getImagePath('trecenas-002.png')} alt="Trecenas" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        <svg className="position-absolute top-0 start-0 w-100 h-100" viewBox="0 0 1000 1000" style={{ pointerEvents: 'none' }}>
                            <g>
                                {trecenas.map((trecena, index) => {
                                    const amplitudTrecena = 360 / trecenas.length;
                                    const anguloInicio = desfasamientoTrecenas + (index * amplitudTrecena);
                                    const anguloFin = anguloInicio + amplitudTrecena;
                                    const pathData = describirArcoInteractivo(centroSVG, centroSVG, 455, 500, anguloInicio, anguloFin);
                                    const esTrecenaActiva = !isSpinning && activeTrecena === trecena.nahuatl;
                                    return (
                                        <path
                                            key={`trecena-${trecena.nahuatl}`}
                                            d={pathData}
                                            fill={esTrecenaActiva ? '#ebcc05de' : 'transparent'}
                                            opacity={esTrecenaActiva ? '1' : '0'}
                                            style={{
                                                mixBlendMode: 'hard-light',
                                                transition: 'opacity 0.3s ease, fill 0.3s ease'
                                            }}
                                        />
                                    );
                                })}
                            </g>
                        </svg>
                    </div>
                    {!isSpinning && (
                        <div className="intersection-glow" style={{
                            position: 'absolute', top: '66.7%', left: '31.9%', width: '60px', height: '60px',
                            background: 'radial-gradient(circle, rgba(160, 142, 43, 0.6) 0%, transparent 50%)',
                            boxShadow: '0 0 60px gold', borderRadius: '50%', zIndex: 15,
                            transform: 'translate(-50%, -50%)', opacity: 0.5
                        }}></div>
                    )}
                </div>
            </div>
            <div className="mt-2 text-center" style={{ transform: `scale(${Math.max(scale, 0.8)})`, zIndex: 20 }}>
                {!isSpinning && activeVeintena ? (
                    <div className="p-3 rounded-pill" style={{
                        background: 'rgba(255, 255, 255, 0.05)', backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 215, 0, 0.3)', boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
                    }}>
                        <span style={{ color: isDark ? '#F8FAFC' : '#0F172A', marginLeft: '15px', opacity: 0.8 }}>Veintena: </span>
                        <span style={{ color: 'gold', fontWeight: 'bold', fontSize: '1.2rem' }}>{activeVeintena}</span>
                        <span style={{ color: isDark ? '#F8FAFC' : '#0F172A', marginLeft: '15px', opacity: 0.8 }}>Trecena: </span>
                        <span style={{ color: 'gold', fontWeight: 'bold', fontSize: '1.2rem' }}>{activeTrecena}</span>
                        <span style={{ color: isDark ? '#F8FAFC' : '#0F172A', marginLeft: '15px', opacity: 0.8 }}>Día {activeRitualDay} de 365</span>
                    </div>
                ) : (
                    <div className="spinning-status" style={{ color: 'rgba(255,255,255,0.4)', letterSpacing: '2px', fontSize: '0.9rem' }}>
                        {isCaso ? "RUEDA CALENDÁRICA BASADA EN LA CORRESPONDENCIA DE CASO" : "RUEDA CALENDÁRICA BASADA EN LA CORRESPONDENCIA DE MEZA"}
                    </div>
                )}
            </div>
        </div>
    );
};
export default CalendarioGiratorio;
