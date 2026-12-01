import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Plotly from 'plotly.js-dist-min';
import _reactPlotly from 'react-plotly.js';
import createPlotlyComponent from 'react-plotly.js/factory';
import fractalData from '../data/fractalData.json';
import MenuLat from './MenuLat';
import { useTheme } from '../../context/ThemeContext';
import {
    getImagePath,
    FRACTAL_RUMBO_COLORS,
    FRACTAL_TRACE_KEYS,
    buildFractalCatContainers,
    buildFractalSegmentCache,
    buildFractalToroRings,
    buildFractalOuterTorus,
    buildActiveToroHighlight,
    obtenerDiaRitual,
    obtenerDiaRitualCaso
} from '../funtions/funtions';
import 'bootstrap/dist/css/bootstrap.min.css';

const PlotComponent = _reactPlotly.default || _reactPlotly;
const Plot = typeof createPlotlyComponent === 'function'
    ? createPlotlyComponent(Plotly)
    : PlotComponent;

// Precalcular contenedores de puntos
const catContainers = buildFractalCatContainers(fractalData);

const Fractal = () => {
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    // Caché incremental creado solo mientras FRACTAL está montado (se libera al cambiar de sección)
    const segmentCache = useMemo(() => buildFractalSegmentCache(fractalData), []);

    // Estados requeridos
    const [currentRepresentation, setCurrentRepresentation] = useState('imagenes'); // por default
    const [followMode, setFollowMode] = useState('trayectoria'); // por default
    const [speed, setSpeed] = useState(150);
    const [currentDay, setCurrentDay] = useState(1);
    const [activeDayData, setActiveDayData] = useState(() => {
        const data = fractalData.points['1'];
        return data ? { day: 1, ...data } : null;
    });

    const plotRef = useRef(null);
    const plotAreaRef = useRef(null);
    const followModeRef = useRef('trayectoria');
    const representationRef = useRef('imagenes');
    const speedRef = useRef(150);
    const [labelsVisibility, setLabelsVisibility] = useState('none');
    const [fechaInput, setFechaInput] = useState('2026-03-12');
    const [horaInput, setHoraInput] = useState('');
    const [fechaResultado, setFechaResultado] = useState(null);
    const currentDayRef = useRef(1);
    const isAnimatingRef = useRef(false);
    const animationFrameIdRef = useRef(null);
    const lastFrameTimeRef = useRef(0);
    const isUserInteractingRef = useRef(false);
    const lastToroRef = useRef(1);
    const targetStopDayRef = useRef(null);
    const animStepSizeRef = useRef(1);
    const savedSceneViewRef = useRef({ camera: null, aspectratio: null });
    const hasUserInteractedCameraRef = useRef(false);
    const initialCameraConfig = useMemo(() => ({
        projection: { type: 'orthographic' },
        eye: { x: 1.25, y: 1.25, z: 1.35 },
        center: { x: 0, y: 0, z: 0 }
    }), []);

    const syncSceneViewToLayout = (el) => {
        const sceneObj = el?._fullLayout?.scene?._scene;
        if (!sceneObj) return null;

        if (sceneObj.camera?.view?.lastT && sceneObj.camera?.view?.flush) {
            sceneObj.camera.view.flush(sceneObj.camera.view.lastT());
        }

        const liveCam = sceneObj.getCamera?.();
        const liveAsp = sceneObj.glplot?.getAspectratio?.();

        if (liveCam && el.layout?.scene) {
            const camCopy = {
                up: { x: liveCam.up.x, y: liveCam.up.y, z: liveCam.up.z },
                center: { x: liveCam.center.x, y: liveCam.center.y, z: liveCam.center.z },
                eye: { x: liveCam.eye.x, y: liveCam.eye.y, z: liveCam.eye.z },
                projection: { type: liveCam.projection?.type || 'orthographic' }
            };
            el.layout.scene.camera = camCopy;
            if (el._fullLayout?.scene) {
                el._fullLayout.scene.camera = {
                    up: { ...camCopy.up },
                    center: { ...camCopy.center },
                    eye: { ...camCopy.eye },
                    projection: { ...camCopy.projection }
                };
            }
            savedSceneViewRef.current.camera = camCopy;
        }

        if (liveAsp && el.layout?.scene) {
            const aspCopy = { x: liveAsp.x, y: liveAsp.y, z: liveAsp.z };
            el.layout.scene.aspectmode = 'manual';
            el.layout.scene.aspectratio = aspCopy;
            if (el._fullLayout?.scene) {
                el._fullLayout.scene.aspectmode = 'manual';
                el._fullLayout.scene.aspectratio = { ...aspCopy };
            }
            savedSceneViewRef.current.aspectratio = aspCopy;
        }

        return savedSceneViewRef.current;
    };

    const updateSidebar = (day) => {
        const data = fractalData.points[day];
        if (data) {
            setActiveDayData({ day, ...data });
            setCurrentDay(day);
        }
    };

    // Configuración de la escena 3D en perspectiva toroidal centrada
    const layout = useMemo(() => ({
        uirevision: 'fractal-view',
        paper_bgcolor: isDark ? '#0F172A' : '#F8FAFC',
        plot_bgcolor: isDark ? '#0F172A' : '#F8FAFC',
        margin: { l: 0, r: 0, b: 0, t: 0 },
        scene: {
            xaxis: { visible: false, showgrid: false, zeroline: false },
            yaxis: { visible: false, showgrid: false, zeroline: false },
            zaxis: { visible: false, showgrid: false, zeroline: false },
            bgcolor: isDark ? '#0B1120' : '#FFFFFF',
            aspectmode: 'data',
            uirevision: 'fractal-view',
            camera: {
                projection: { type: 'orthographic' },
                eye: { x: 1.25, y: 1.25, z: 1.35 },
                center: { x: 0, y: 0, z: 0 }
            }
        },
        showlegend: false,
        modebar: {
            orientation: 'h',
            bgcolor: 'transparent',
            color: isDark ? '#64748B' : '#94A3B8',
            activecolor: isDark ? '#38BDF8' : '#2563EB'
        }
    }), []);

    const layoutRef = useRef(layout);

    useEffect(() => {
        followModeRef.current = followMode;
    }, [followMode]);

    useEffect(() => {
        representationRef.current = currentRepresentation;
    }, [currentRepresentation]);

    useEffect(() => {
        speedRef.current = speed;
    }, [speed]);

    const isThemeMountedRef = useRef(false);

    useEffect(() => {
        if (!isThemeMountedRef.current) {
            isThemeMountedRef.current = true;
            return;
        }
        const plotDiv = plotRef.current?.el;
        if (plotDiv && plotDiv._fullLayout) {
            try {
                if (hasUserInteractedCameraRef.current) {
                    syncSceneViewToLayout(plotDiv);
                }
                Plotly.relayout(plotDiv, {
                    paper_bgcolor: isDark ? '#0F172A' : '#F8FAFC',
                    plot_bgcolor: isDark ? '#0F172A' : '#F8FAFC',
                    'scene.bgcolor': isDark ? '#0B1120' : '#FFFFFF',
                    'modebar.color': isDark ? '#64748B' : '#94A3B8',
                    'modebar.activecolor': isDark ? '#38BDF8' : '#2563EB'
                });
            } catch (err) {
                console.warn('Theme relayout skipped:', err);
            }
        }
    }, [isDark]);

    // Precarga de imágenes de glifos y numerales
    useEffect(() => {
        Object.keys(fractalData.points).slice(0, 260).forEach((key) => {
            const data = fractalData.points[key];
            if (data.symFile) {
                const symImg = new Image();
                symImg.src = getImagePath(data.symFile);
            }
            const numeralFile = data.q === 0 ? '13.png' : `${data.q}.png`;
            const numImg = new Image();
            numImg.src = getImagePath(numeralFile);
        });
        currentDayRef.current = 1;
        return () => {
            isAnimatingRef.current = false;
            targetStopDayRef.current = null;
            animStepSizeRef.current = 1;
            savedSceneViewRef.current = { camera: null, aspectratio: null };
            hasUserInteractedCameraRef.current = false;
            const plotDiv = plotRef.current?.el;
            if (plotDiv) {
                clearTimeout(plotDiv._wheelTimeout);
                clearTimeout(plotDiv._mouseSyncTimeout);
                if (plotDiv._windowMouseUpHandler) {
                    window.removeEventListener('mouseup', plotDiv._windowMouseUpHandler, true);
                }
                if (plotDiv._modebarClickCaptureHandler) {
                    plotDiv.removeEventListener('click', plotDiv._modebarClickCaptureHandler, true);
                }
                if (plotDiv._wheelCaptureHandler) {
                    plotDiv.removeEventListener('wheel', plotDiv._wheelCaptureHandler, true);
                }
            }
            if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
        };
    }, []);

    // Observer para redimensionar el gráfico responsivamente
    useEffect(() => {
        const timer = setTimeout(() => {
            const plotDiv = plotRef.current?.el;
            if (plotDiv) Plotly.Plots.resize(plotDiv);
        }, 120);

        let resizeObserver;
        if (plotAreaRef.current) {
            resizeObserver = new ResizeObserver(() => {
                const plotDiv = plotRef.current?.el;
                if (plotDiv) {
                    if (hasUserInteractedCameraRef.current) {
                        syncSceneViewToLayout(plotDiv);
                    }
                    Plotly.Plots.resize(plotDiv);
                }
            });
            resizeObserver.observe(plotAreaRef.current);
        }

        return () => {
            clearTimeout(timer);
            if (resizeObserver) resizeObserver.disconnect();
        };
    }, []);

    // Actualización de escena por frame (ultra-optimizada con caché de segmentos)
    const applyDayUpdate = (targetDay) => {
        const plotDiv = plotRef.current?.el;
        if (!plotDiv) return;

        const currentPt = fractalData.trajectory[targetDay - 1];
        if (!currentPt) return;

        const ptMeta = fractalData.points[currentPt.n];
        if (!ptMeta) return;

        const textLabel = representationRef.current === 'numeros'
            ? `(${ptMeta.q},${ptMeta.r})`
            : `${ptMeta.numeral}-${ptMeta.symName}`;

        // Usar el caché precalculado (evita recorrer ~18,980 puntos en cada frame)
        const c = segmentCache.counts[targetDay];
        const segX_impar = segmentCache.flat.toro_impar.x.slice(0, c.toro_impar);
        const segY_impar = segmentCache.flat.toro_impar.y.slice(0, c.toro_impar);
        const segZ_impar = segmentCache.flat.toro_impar.z.slice(0, c.toro_impar);
        const segX_par = segmentCache.flat.toro_par.x.slice(0, c.toro_par);
        const segY_par = segmentCache.flat.toro_par.y.slice(0, c.toro_par);
        const segZ_par = segmentCache.flat.toro_par.z.slice(0, c.toro_par);
        const segX_nemon = segmentCache.flat.nemontemi.x.slice(0, c.nemontemi);
        const segY_nemon = segmentCache.flat.nemontemi.y.slice(0, c.nemontemi);
        const segZ_nemon = segmentCache.flat.nemontemi.z.slice(0, c.nemontemi);

        // Conservar ángulo y zoom actuales antes de actualizar trazas
        if (hasUserInteractedCameraRef.current && !isUserInteractingRef.current) {
            syncSceneViewToLayout(plotDiv);
        }

        // Si cambió de toro, actualizar la silueta destacada del toro activo (Traza 1)
        if (ptMeta.toro !== lastToroRef.current) {
            const newAro = buildActiveToroHighlight(ptMeta.toro, 24.0, 3.0, 0.85);
            Plotly.restyle(plotDiv, {
                x: [newAro.x],
                y: [newAro.y],
                z: [newAro.z],
                name: [`Toro Actual ${ptMeta.toro}`]
            }, [1]);
            lastToroRef.current = ptMeta.toro;
        }

        // Actualizar segmentos de trayectoria (10: impar gris claro, 11: par gris oscuro, 12: nemontemi morado) y Generador Activo (13)
        Plotly.restyle(plotDiv, {
            x: [segX_impar, segX_par, segX_nemon, [currentPt.x]],
            y: [segY_impar, segY_par, segY_nemon, [currentPt.y]],
            z: [segZ_impar, segZ_par, segZ_nemon, [currentPt.z]],
            text: [null, null, null, [textLabel]],
            'textfont.size': [null, null, null, [representationRef.current === 'numeros' ? 18 : 13]],
            'marker.color': [
                null, null, null,
                [ptMeta.classKey === 'nemontemi'
                    ? '#9333EA'
                    : '#EF4444'
                ]
            ]
        }, [10, 11, 12, 13]);

        if (followModeRef.current === 'trayectoria') {
            updateSidebar(targetDay);
        } else {
            setCurrentDay(targetDay);
        }
    };

    const runFrameStep = (timestamp) => {
        if (!isAnimatingRef.current) return;
        const plotDiv = plotRef.current?.el;
        if (!plotDiv) {
            animationFrameIdRef.current = requestAnimationFrame(runFrameStep);
            return;
        }

        if (isUserInteractingRef.current) {
            lastFrameTimeRef.current = timestamp;
            animationFrameIdRef.current = requestAnimationFrame(runFrameStep);
            return;
        }

        if (!lastFrameTimeRef.current) lastFrameTimeRef.current = timestamp;
        const elapsed = timestamp - lastFrameTimeRef.current;

        if (elapsed >= speedRef.current) {
            lastFrameTimeRef.current = timestamp;
            const totalPoints = fractalData.trajectory.length;
            const stopDay = targetStopDayRef.current !== null
                ? Math.min(totalPoints, targetStopDayRef.current)
                : totalPoints;

            if (currentDayRef.current >= stopDay) {
                targetStopDayRef.current = null;
                animStepSizeRef.current = 1;
                handlePause();
                return;
            }

            const step = animStepSizeRef.current || 1;
            const nextDay = Math.min(stopDay, currentDayRef.current + step);
            currentDayRef.current = nextDay;
            applyDayUpdate(nextDay);

            if (nextDay >= stopDay) {
                targetStopDayRef.current = null;
                animStepSizeRef.current = 1;
                handlePause();
                return;
            }
        }

        animationFrameIdRef.current = requestAnimationFrame(runFrameStep);
    };

    const startAnimation = (preserveTarget = false) => {
        if (!preserveTarget) {
            targetStopDayRef.current = null;
            animStepSizeRef.current = 1;
        }
        if (isAnimatingRef.current) return;
        isAnimatingRef.current = true;
        lastFrameTimeRef.current = 0;
        animationFrameIdRef.current = requestAnimationFrame(runFrameStep);
    };

    const handlePlay = () => {
        startAnimation(false);
    };

    const handlePause = () => {
        isAnimatingRef.current = false;
        if (animationFrameIdRef.current) {
            cancelAnimationFrame(animationFrameIdRef.current);
            animationFrameIdRef.current = null;
        }
    };

    const handleReset = () => {
        handlePause();
        targetStopDayRef.current = null;
        animStepSizeRef.current = 1;
        setFechaResultado(null);
        currentDayRef.current = 1;
        applyDayUpdate(1);
        updateSidebar(1);
    };

    const handleVerFecha = (tipo) => {
        if (!fechaInput) return;
        handlePause();

        const res = tipo === 'meza'
            ? obtenerDiaRitual(fechaInput, horaInput)
            : obtenerDiaRitualCaso(fechaInput, horaInput);

        if (!res || !res.day) return;

        const totalPoints = fractalData.trajectory.length;
        const targetDay = Math.max(1, Math.min(totalPoints, res.day));

        setFechaResultado({
            metodo: tipo === 'meza' ? 'Meza' : 'Caso',
            ...res,
            day: targetDay
        });

        currentDayRef.current = 1;
        applyDayUpdate(1);
        updateSidebar(1);

        if (targetDay <= 1) {
            targetStopDayRef.current = null;
            animStepSizeRef.current = 1;
            return;
        }

        targetStopDayRef.current = targetDay;
        animStepSizeRef.current = targetDay <= 260 ? 1 : Math.max(1, Math.ceil(targetDay / 160));
        startAnimation(true);
    };

    const handleGoToDay = (dayNum) => {
        const clampedDay = Math.max(1, Math.min(fractalData.trajectory.length, parseInt(dayNum) || 1));
        currentDayRef.current = clampedDay;
        applyDayUpdate(clampedDay);
        updateSidebar(clampedDay);
    };

    const handleJumpToro = (offset) => {
        const targetDay = currentDayRef.current + (offset * 260);
        handleGoToDay(targetDay);
    };

    const handleJumpNextNemontemi = () => {
        for (let d = currentDayRef.current + 1; d <= fractalData.trajectory.length; d++) {
            if (fractalData.points[d]?.classKey === 'nemontemi') {
                handleGoToDay(d);
                return;
            }
        }
        handleGoToDay(361);
    };

    const handleJumpNextInicioAnio = () => {
        for (let d = currentDayRef.current + 1; d <= fractalData.trajectory.length; d++) {
            if (fractalData.points[d]?.isInicioAnio && d > 1) {
                handleGoToDay(d);
                return;
            }
        }
        handleGoToDay(366);
    };

    // Eventos de Plotly (se enlazan una sola vez al inicializar para no interferir con herramientas de cámara)
    const bindPlotlyEvents = (el) => {
        if (!el || el._FRACTALEventsBound) return;
        el._FRACTALEventsBound = true;

        el.on('plotly_hover', (data) => {
            if (followModeRef.current === 'cursor' && !isAnimatingRef.current) {
                const pt = data.points[0];
                if (pt && pt.customdata) {
                    updateSidebar(pt.customdata);
                }
            }
        });

        el.on('plotly_click', (data) => {
            if (followModeRef.current === 'cursor') {
                const pt = data.points[0];
                if (pt && pt.customdata) {
                    updateSidebar(pt.customdata);
                }
            }
        });

        const scheduleSyncView = (delayMs = 150) => {
            clearTimeout(el._mouseSyncTimeout);
            el._mouseSyncTimeout = setTimeout(() => {
                syncSceneViewToLayout(el);
            }, delayMs);
        };

        const targetContainer = el.querySelector('.gl-container') || el.querySelector('canvas') || el;
        if (targetContainer) {
            targetContainer.onmousedown = () => {
                isUserInteractingRef.current = true;
                hasUserInteractedCameraRef.current = true;
            };
            targetContainer.onmouseup = () => {
                isUserInteractingRef.current = false;
                scheduleSyncView(150);
            };
            targetContainer.onmouseleave = () => {
                isUserInteractingRef.current = false;
            };
        }

        // Capturar fin de arrastre aunque el usuario suelte el clic fuera del canvas
        const handleWindowMouseUp = () => {
            if (!isUserInteractingRef.current) return;
            isUserInteractingRef.current = false;
            hasUserInteractedCameraRef.current = true;
            scheduleSyncView(150);
        };
        if (el._windowMouseUpHandler) {
            window.removeEventListener('mouseup', el._windowMouseUpHandler, true);
        }
        el._windowMouseUpHandler = handleWindowMouseUp;
        window.addEventListener('mouseup', handleWindowMouseUp, true);

        const handleWheelCapture = (e) => {
            const currentDragmode = el._fullLayout?.scene?.dragmode || el.layout?.scene?.dragmode;
            if (currentDragmode !== 'zoom') {
                e.stopImmediatePropagation();
                e.preventDefault();
                return;
            }
            isUserInteractingRef.current = true;
            hasUserInteractedCameraRef.current = true;
            clearTimeout(el._wheelTimeout);
            el._wheelTimeout = setTimeout(() => {
                isUserInteractingRef.current = false;
                syncSceneViewToLayout(el);
            }, 150);
        };

        el.removeEventListener('wheel', el._wheelCaptureHandler, true);
        el._wheelCaptureHandler = handleWheelCapture;
        el.addEventListener('wheel', handleWheelCapture, true);

        // Cambiar entre herramientas 3D (Zoom, Pan, Orbital, Turntable) sin reiniciar la cámara ni el tamaño actual
        const handleModebarClickCapture = (e) => {
            const btn = e.target?.closest?.('.modebar-btn');
            if (!btn) return;
            const attr = btn.getAttribute('data-attr');

            if (attr === 'resetDefault' || attr === 'resetLastSave') {
                savedSceneViewRef.current = { camera: null, aspectratio: null };
                hasUserInteractedCameraRef.current = false;
                if (el.layout?.scene) {
                    el.layout.scene.aspectmode = 'data';
                    delete el.layout.scene.aspectratio;
                    el.layout.scene.camera = { ...initialCameraConfig };
                }
                return;
            }

            if (attr === 'scene.dragmode') {
                const newDragmode = btn.getAttribute('data-val');
                if (!newDragmode) return;

                e.stopImmediatePropagation();
                e.preventDefault();

                hasUserInteractedCameraRef.current = true;
                syncSceneViewToLayout(el);

                const sceneObj = el._fullLayout?.scene?._scene;
                if (el.layout?.scene) el.layout.scene.dragmode = newDragmode;
                if (el._fullLayout?.scene) el._fullLayout.scene.dragmode = newDragmode;
                const topDragmode = newDragmode === 'pan' ? 'pan' : 'zoom';
                if (el.layout) el.layout.dragmode = topDragmode;
                if (el._fullLayout) el._fullLayout.dragmode = topDragmode;

                if (sceneObj?.updateFx) {
                    sceneObj.updateFx(newDragmode, el._fullLayout?.scene?.hovermode || 'closest');
                }

                if (el._fullLayout?._modebar?.updateActiveButton) {
                    el._fullLayout._modebar.updateActiveButton(btn);
                } else {
                    const modebarBtns = el.querySelectorAll('.modebar-btn[data-attr="scene.dragmode"]');
                    modebarBtns.forEach((b) => {
                        b.classList.toggle('active', b.getAttribute('data-val') === newDragmode);
                    });
                }
            }
        };

        if (el._modebarClickCaptureHandler) {
            el.removeEventListener('click', el._modebarClickCaptureHandler, true);
        }
        el._modebarClickCaptureHandler = handleModebarClickCapture;
        el.addEventListener('click', handleModebarClickCapture, true);
    };

    // Trazas estáticas de categorías para los 18,980 puntos (Puntos más pequeños y ligeros)
    const categoryTraces = useMemo(() => FRACTAL_TRACE_KEYS.map((cat_key) => {
        const cat = catContainers[cat_key];
        const isBase = cat_key === 'base';

        // Para 'base' usamos solo 'markers' para ahorrar miles de text nodes WebGL
        const traceMode = (isBase && labelsVisibility !== 'all') ? 'markers' : 'markers+text';

        let textColor = 'rgba(0,0,0,0)';
        if (labelsVisibility === 'all') {
            textColor = isDark ? '#E2E8F0' : '#334155';
        } else if (labelsVisibility === 'highlights') {
            textColor = ['base', 'familia_q_1'].includes(cat_key)
                ? 'rgba(0,0,0,0)'
                : (isDark ? '#F8FAFC' : '#1E293B');
        }

        return {
            type: 'scatter3d',
            x: cat.x,
            y: cat.y,
            z: cat.z,
            mode: traceMode,
            marker: {
                size: cat.size,
                color: cat.color,
                symbol: cat.symbol,
                opacity: isBase ? 0.35 : 0.95,
                line: {
                    color: isBase ? 'rgba(0,0,0,0)' : '#FFFFFF',
                    width: isBase ? 0 : 0.6
                }
            },
            text: currentRepresentation === 'numeros' ? cat.text_num : cat.text_img,
            textposition: 'top center',
            textfont: {
                color: textColor,
                size: currentRepresentation === 'numeros' ? 11 : 9,
                family: 'Arial, sans-serif'
            },
            hovertext: cat.hover,
            hoverinfo: 'text',
            customdata: cat.n,
            name: cat.name
        };
    }), []);

    // Segmentos iniciales de trayectoria activa (usando caché)
    const initialSegments = useMemo(() => {
        const c = segmentCache.counts[currentDayRef.current] || segmentCache.counts[1];
        return {
            toro_impar: {
                x: segmentCache.flat.toro_impar.x.slice(0, c.toro_impar),
                y: segmentCache.flat.toro_impar.y.slice(0, c.toro_impar),
                z: segmentCache.flat.toro_impar.z.slice(0, c.toro_impar)
            },
            toro_par: {
                x: segmentCache.flat.toro_par.x.slice(0, c.toro_par),
                y: segmentCache.flat.toro_par.y.slice(0, c.toro_par),
                z: segmentCache.flat.toro_par.z.slice(0, c.toro_par)
            },
            nemontemi: {
                x: segmentCache.flat.nemontemi.x.slice(0, c.nemontemi),
                y: segmentCache.flat.nemontemi.y.slice(0, c.nemontemi),
                z: segmentCache.flat.nemontemi.z.slice(0, c.nemontemi)
            }
        };
    }, []);
    const initialPt = fractalData.trajectory[currentDayRef.current - 1] || fractalData.trajectory[0];
    const initialMeta = fractalData.points[initialPt.n];

    const activeToroHighlightTrace = useMemo(() => buildActiveToroHighlight(1, 24.0, 3.0, 0.85), []);

    // Líneas de trayectoria alternadas por toro (impar: gris claro, par: gris oscuro, nemontemi: morado)
    const plotData = useMemo(() => {
        const trailTraces = [
            {
                type: 'scatter3d', mode: 'lines', name: 'Trayectoria Toros 1,3,5.. (Gris Claro)',
                hoverinfo: 'skip', opacity: 1.0,
                x: initialSegments.toro_impar.x,
                y: initialSegments.toro_impar.y,
                z: initialSegments.toro_impar.z,
                line: { color: isDark ? '#CBD5E1' : '#94A3B8', width: 1.8 }
            },
            {
                type: 'scatter3d', mode: 'lines', name: 'Trayectoria Toros 2,4,6.. (Gris Oscuro)',
                hoverinfo: 'skip', opacity: 1.0,
                x: initialSegments.toro_par.x,
                y: initialSegments.toro_par.y,
                z: initialSegments.toro_par.z,
                line: { color: isDark ? '#475569' : '#1E293B', width: 1.8 }
            },
            {
                type: 'scatter3d', mode: 'lines', name: 'Trayectoria Nemontemi (Morado)',
                hoverinfo: 'skip', opacity: 1.0,
                x: initialSegments.nemontemi.x,
                y: initialSegments.nemontemi.y,
                z: initialSegments.nemontemi.z,
                line: { color: '#9333EA', width: 2.8 }
            }
        ];

        // Traza 13: Generador Activo más fino
        const tracerTrace = {
            type: 'scatter3d',
            x: [initialPt.x], y: [initialPt.y], z: [initialPt.z],
            mode: 'markers+text',
            marker: {
                size: 8,
                color: '#EF4444',
                symbol: 'circle',
                line: { color: '#FFFFFF', width: 1.5 }
            },
            text: [currentRepresentation === 'numeros' ? `(${initialMeta.q},${initialMeta.r})` : `${initialMeta.numeral}-${initialMeta.symName}`],
            textposition: 'top center',
            textfont: {
                color: isDark ? '#38BDF8' : '#0369A1',
                size: currentRepresentation === 'numeros' ? 18 : 13,
                family: 'Arial Black, Arial, sans-serif'
            },
            name: 'Generador Activo',
            hoverinfo: 'skip'
        };

        const ringsTrace = buildFractalToroRings(73, 24.0, 3.0, 0.85);
        const outerTorusTrace = buildFractalOuterTorus(24.0, 3.85);

        return [
            ringsTrace,
            activeToroHighlightTrace,
            ...categoryTraces,
            ...trailTraces,
            tracerTrace,
            outerTorusTrace
        ];
    }, []);

    const plotConfig = useMemo(() => ({
        responsive: true,
        displayModeBar: true,
        displaylogo: false,
        modeBarButtonsToAdd: ['orbitRotation', 'turntableRotation', 'pan3d', 'zoom3d', 'resetCameraDefault']
    }), []);

    const plotStyle = useMemo(() => ({ width: '100%', height: '100%' }), []);

    const handlePlotReady = useCallback((figure, el) => {
        bindPlotlyEvents(el);
    }, []);

    // Alternar representación
    const toggleLabelsRepresentation = (mode) => {
        setCurrentRepresentation(mode);
        const plotDiv = plotRef.current?.el;
        if (!plotDiv) return;

        if (hasUserInteractedCameraRef.current) {
            syncSceneViewToLayout(plotDiv);
        }

        const textMatrix = FRACTAL_TRACE_KEYS.map((key) =>
            catContainers[key][mode === 'numeros' ? 'text_num' : 'text_img']
        );
        const fontSizes = mode === 'numeros'
            ? [9, 9, 10, 10, 10, 10, 10, 10]
            : [9, 9, 11, 11, 11, 11, 11, 11];

        Plotly.restyle(plotDiv, {
            text: textMatrix,
            'textfont.size': fontSizes
        }, [2, 3, 4, 5, 6, 7, 8, 9]);

        const currentPtData = fractalData.trajectory[currentDayRef.current - 1];
        if (currentPtData) {
            const currentMeta = fractalData.points[currentPtData.n];
            if (currentMeta) {
                const updatedLabel = mode === 'numeros'
                    ? `(${currentMeta.q},${currentMeta.r})`
                    : `${currentMeta.numeral}-${currentMeta.symName}`;
                Plotly.restyle(plotDiv, {
                    text: [[updatedLabel]],
                    'textfont.size': mode === 'numeros' ? 18 : 13
                }, [13]);
            }
        }
    };

    // Alternar visibilidad de etiquetas
    const toggleLabelsVisibility = (visibilityMode) => {
        setLabelsVisibility(visibilityMode);
        const plotDiv = plotRef.current?.el;
        if (!plotDiv) return;

        if (hasUserInteractedCameraRef.current) {
            syncSceneViewToLayout(plotDiv);
        }

        const targetIndices = [2, 3, 4, 5, 6, 7, 8, 9];
        if (visibilityMode === 'none') {
            Plotly.restyle(plotDiv, {
                mode: ['markers', 'markers+text', 'markers+text', 'markers+text', 'markers+text', 'markers+text', 'markers+text', 'markers+text'],
                'textfont.color': 'rgba(0,0,0,0)'
            }, targetIndices);
        } else if (visibilityMode === 'highlights') {
            const colorsArray = [
                'rgba(0,0,0,0)', 'rgba(0,0,0,0)',
                isDark ? '#F8FAFC' : '#1E293B',
                isDark ? '#F8FAFC' : '#1E293B',
                isDark ? '#F8FAFC' : '#1E293B',
                isDark ? '#F8FAFC' : '#1E293B',
                isDark ? '#F8FAFC' : '#1E293B',
                isDark ? '#F8FAFC' : '#1E293B'
            ];
            Plotly.restyle(plotDiv, {
                mode: ['markers', 'markers+text', 'markers+text', 'markers+text', 'markers+text', 'markers+text', 'markers+text', 'markers+text'],
                'textfont.color': colorsArray
            }, targetIndices);
        } else if (visibilityMode === 'all') {
            Plotly.restyle(plotDiv, {
                mode: 'markers+text',
                'textfont.color': isDark ? '#E2E8F0' : '#334155'
            }, targetIndices);
        }
    };

    const updatePlaySpeed = (val) => {
        setSpeed(parseInt(val));
    };

    const getBadgeStyle = (meta) => {
        if (!meta) return { bg: '#E2E8F0', color: '#0F172A' };
        if (meta.classKey === 'nemontemi') {
            return { bg: FRACTAL_RUMBO_COLORS.nemontemi, color: '#FFFFFF' };
        }
        if (meta.classKey === 'inicio_anio') {
            return { bg: FRACTAL_RUMBO_COLORS.inicio_anio, color: '#FFFFFF' };
        }
        if (meta.classKey === 'familia_q_1') {
            return { bg: '#00CEC9', color: '#0F172A' };
        }
        if (FRACTAL_RUMBO_COLORS[meta.classKey]) {
            return { bg: FRACTAL_RUMBO_COLORS[meta.classKey], color: '#0F172A' };
        }
        return { bg: isDark ? '#334155' : '#CBD5E1', color: isDark ? '#F8FAFC' : '#334155' };
    };

    const badgeStyle = getBadgeStyle(activeDayData);

    return (
        <div id="app-container" style={{
            display: 'flex',
            width: '100vw',
            height: '100vh',
            backgroundColor: isDark ? '#0B1120' : '#F8FAFC',
            color: isDark ? '#F8FAFC' : '#0F172A',
            fontFamily: 'Arial, sans-serif',
            overflow: 'hidden',
            transition: 'background-color 0.3s ease, color 0.3s ease'
        }}>
            {/* Menú de Navegación Lateral Desplegable */}
            <MenuLat />

            {/* Área Principal del Gráfico 3D Plotly */}
            <div id="plot-area" ref={plotAreaRef} style={{
                flex: 1,
                height: '100%',
                position: 'relative',
                backgroundColor: isDark ? '#0B1120' : '#F8FAFC'
            }}>
                {/* Texto descriptivo de herramientas 3D situado a la izquierda (al lado del menú), dejando libre la esquina superior derecha */}
                <div style={{
                    position: 'absolute',
                    top: '12px',
                    left: '68px',
                    zIndex: 10,
                    fontSize: '11px',
                    color: isDark ? '#94A3B8' : '#64748B',
                    fontWeight: '400',
                    pointerEvents: 'none',
                    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(248, 250, 252, 0.85)',
                    backdropFilter: 'blur(4px)',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                }}>
                    <span style={{ color: '#2563EB', fontWeight: 'bold' }}>🛈</span>
                    Usa las herramientas de cámara 3D situadas a la derecha para rotar, orbitar y hacer zoom cuando el gráfico esté en pausa.
                </div>

                {/* Gráfico 3D Plotly */}
                <Plot
                    ref={plotRef}
                    data={plotData}
                    layout={layout}
                    config={plotConfig}
                    style={plotStyle}
                    onInitialized={handlePlotReady}
                />

                {/* Línea de Avance del Día Actual (n) - Barra interactiva inferior */}
                <div style={{
                    position: 'absolute',
                    bottom: '12px',
                    left: '16px',
                    right: '16px',
                    zIndex: 15,
                    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.92)',
                    backdropFilter: 'blur(8px)',
                    border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
                    borderRadius: '12px',
                    padding: '8px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.15)'
                }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 'clamp(10px, 1.2vh, 12px)',
                        fontWeight: 700
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{
                                backgroundColor: isDark ? '#0284C7' : '#0284C7',
                                color: '#FFFFFF',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontFamily: 'monospace',
                                fontSize: '12px'
                            }}>
                                Día Actual (n): {currentDay} / 18,980
                            </span>
                            <span style={{ color: isDark ? '#38BDF8' : '#0369A1' }}>
                                Toro {activeDayData?.toro || 1} de 73 (Día {activeDayData?.diaToro || 1} de 260)
                            </span>
                            <span style={{ color: isDark ? '#A78BFA' : '#7C3AED' }}>
                                Año Solar {activeDayData?.anio || 1} de 52 (Día {activeDayData?.diaAnio || 1} de 365)
                            </span>
                        </div>

                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                            <button
                                onClick={handleJumpNextNemontemi}
                                title="Saltar al próximo período Nemontemi (5 días morados)"
                                style={{
                                    backgroundColor: FRACTAL_RUMBO_COLORS.nemontemi,
                                    color: '#FFF',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '3px 8px',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                }}
                            >
                                🟣 Nemontemi
                            </button>
                            <button
                                onClick={handleJumpNextInicioAnio}
                                title="Saltar al próximo inicio de año de 365 días (café)"
                                style={{
                                    backgroundColor: FRACTAL_RUMBO_COLORS.inicio_anio,
                                    color: '#FFF',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '3px 8px',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                }}
                            >
                                🟤 Inicio de Año
                            </button>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button
                            onClick={() => handleJumpToro(-1)}
                            title="Retroceder 1 Toro (-260 días)"
                            style={{
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: isDark ? '#334155' : '#E2E8F0',
                                color: isDark ? '#F8FAFC' : '#0F172A',
                                fontWeight: 700,
                                fontSize: '11px',
                                cursor: 'pointer'
                            }}
                        >
                            ◄◄ Toro
                        </button>
                        <button
                            onClick={() => handleGoToDay(currentDay - 1)}
                            title="Día anterior (-1)"
                            style={{
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: isDark ? '#334155' : '#E2E8F0',
                                color: isDark ? '#F8FAFC' : '#0F172A',
                                fontWeight: 700,
                                fontSize: '11px',
                                cursor: 'pointer'
                            }}
                        >
                            ◄
                        </button>

                        <input
                            type="range"
                            min="1"
                            max="18980"
                            value={currentDay}
                            onChange={(e) => handleGoToDay(e.target.value)}
                            style={{
                                flex: 1,
                                cursor: 'pointer',
                                accentColor: isDark ? '#38BDF8' : '#2563EB'
                            }}
                        />

                        <button
                            onClick={() => handleGoToDay(currentDay + 1)}
                            title="Día siguiente (+1)"
                            style={{
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: isDark ? '#334155' : '#E2E8F0',
                                color: isDark ? '#F8FAFC' : '#0F172A',
                                fontWeight: 700,
                                fontSize: '11px',
                                cursor: 'pointer'
                            }}
                        >
                            ►
                        </button>
                        <button
                            onClick={() => handleJumpToro(1)}
                            title="Avanzar 1 Toro (+260 días)"
                            style={{
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: isDark ? '#334155' : '#E2E8F0',
                                color: isDark ? '#F8FAFC' : '#0F172A',
                                fontWeight: 700,
                                fontSize: '11px',
                                cursor: 'pointer'
                            }}
                        >
                            Toro ►►
                        </button>
                    </div>
                </div>
            </div>

            {/* Menú Lateral del lado derecho de FRACTAL interactivo */}
            <div id="sidebar" style={{
                width: '24%',
                minWidth: '290px',
                maxWidth: '400px',
                height: '100%',
                backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                borderLeft: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                padding: '1.4vh 1.1vw',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.8vh',
                boxSizing: 'border-box',
                overflowY: 'auto',
                transition: 'background-color 0.3s ease, border-color 0.3s ease'
            }}>
                {/* Título de la Aplicación */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <h1 style={{
                        margin: 0,
                        fontSize: 'clamp(1rem, 2vh, 1.25rem)',
                        fontWeight: 800,
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        lineHeight: '1.2'
                    }}>
                        Kāuhnemismachiyotl
                    </h1>
                    <h5 style={{
                        margin: 0,
                        fontSize: 'clamp(0.9rem, 1.8vh, 1.05rem)',
                        fontWeight: 700,
                        color: isDark ? '#38BDF8' : '#0284C7',
                        lineHeight: '1.1'
                    }}>
                        Xiuhmolpilli (Atadura de Años)
                    </h5>
                    <div style={{
                        fontSize: 'clamp(9px, 1.1vh, 10px)',
                        color: '#64748B',
                        fontWeight: 700,
                        letterSpacing: '0.8px',
                        textTransform: 'uppercase',
                        marginTop: '2px'
                    }}>
                        FRACTAL Tórico 3D · Toro de 73 Toros × 260 Días = 52 Años
                    </div>
                </div>

                {/* 1. Controles de Reproducción del Plotly */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{
                        fontSize: 'clamp(9px, 1.2vh, 11px)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: isDark ? '#94A3B8' : '#475569',
                        marginBottom: '0.3vh'
                    }}>
                        Controles de Reproducción
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            onClick={handlePlay}
                            style={{
                                flex: 1,
                                padding: 'clamp(6px, 0.9vh, 9px)',
                                backgroundColor: '#10B981',
                                color: '#0F172A',
                                border: 'none',
                                borderRadius: '8px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                fontSize: 'clamp(10px, 1.3vh, 12px)'
                            }}
                        >
                            ► Play
                        </button>
                        <button
                            onClick={handlePause}
                            style={{
                                flex: 1,
                                padding: 'clamp(6px, 0.9vh, 9px)',
                                backgroundColor: '#EF4444',
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '8px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                fontSize: 'clamp(10px, 1.3vh, 12px)'
                            }}
                        >
                            ⏸ Pause
                        </button>
                        <button
                            onClick={handleReset}
                            title="Reiniciar al Día 1"
                            style={{
                                padding: 'clamp(6px, 0.9vh, 9px) 12px',
                                backgroundColor: isDark ? '#334155' : '#E2E8F0',
                                color: isDark ? '#F8FAFC' : '#0F172A',
                                border: 'none',
                                borderRadius: '8px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                fontSize: 'clamp(10px, 1.3vh, 12px)'
                            }}
                        >
                            ↺
                        </button>
                    </div>
                </div>

                {/* 2. Representación por pares (q,r) o numeral,glifo (por default) */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{
                        fontSize: 'clamp(9px, 1.2vh, 11px)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: isDark ? '#94A3B8' : '#475569',
                        marginBottom: '0.3vh'
                    }}>
                        Representación
                    </div>
                    <div style={{
                        display: 'flex',
                        backgroundColor: isDark ? '#0F172A' : '#F1F5F9',
                        borderRadius: '8px',
                        padding: '3px'
                    }}>
                        <button
                            className={`selector-btn ${currentRepresentation === 'imagenes' ? 'active' : ''}`}
                            onClick={() => toggleLabelsRepresentation('imagenes')}
                            style={{
                                flex: 1,
                                padding: 'clamp(6px, 0.8vh, 8px) 4px',
                                fontSize: 'clamp(9px, 1.2vh, 11px)',
                                fontWeight: 600,
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                backgroundColor: currentRepresentation === 'imagenes' ? (isDark ? '#38BDF8' : '#2563EB') : 'transparent',
                                color: currentRepresentation === 'imagenes' ? (isDark ? '#0F172A' : '#FFFFFF') : (isDark ? '#94A3B8' : '#64748B'),
                                transition: 'all 0.3s ease'
                            }}
                        >
                            (Numeral, Glifo)
                        </button>
                        <button
                            className={`selector-btn ${currentRepresentation === 'numeros' ? 'active' : ''}`}
                            onClick={() => toggleLabelsRepresentation('numeros')}
                            style={{
                                flex: 1,
                                padding: 'clamp(6px, 0.8vh, 8px) 4px',
                                fontSize: 'clamp(9px, 1.2vh, 11px)',
                                fontWeight: 600,
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                backgroundColor: currentRepresentation === 'numeros' ? (isDark ? '#38BDF8' : '#2563EB') : 'transparent',
                                color: currentRepresentation === 'numeros' ? (isDark ? '#0F172A' : '#FFFFFF') : (isDark ? '#94A3B8' : '#64748B'),
                                transition: 'all 0.3s ease'
                            }}
                        >
                            Pares (q, r)
                        </button>
                    </div>
                </div>

                {/* 3. Modo de seguimiento dejando el de animar por default */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{
                        fontSize: 'clamp(9px, 1.2vh, 11px)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: isDark ? '#94A3B8' : '#475569',
                        marginBottom: '0.3vh'
                    }}>
                        Modo de Seguimiento
                    </div>
                    <div style={{
                        display: 'flex',
                        backgroundColor: isDark ? '#0F172A' : '#F1F5F9',
                        borderRadius: '8px',
                        padding: '3px'
                    }}>
                        <button
                            className={`selector-btn ${followMode === 'trayectoria' ? 'active' : ''}`}
                            onClick={() => setFollowMode('trayectoria')}
                            style={{
                                flex: 1,
                                padding: 'clamp(6px, 0.8vh, 8px) 4px',
                                fontSize: 'clamp(9px, 1.2vh, 11px)',
                                fontWeight: 600,
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                backgroundColor: followMode === 'trayectoria' ? (isDark ? '#2563EB' : '#1D4ED8') : 'transparent',
                                color: followMode === 'trayectoria' ? '#F8FAFC' : (isDark ? '#94A3B8' : '#64748B'),
                                transition: 'all 0.3s ease'
                            }}
                        >
                            Al Animar
                        </button>
                        <button
                            className={`selector-btn ${followMode === 'cursor' ? 'active' : ''}`}
                            onClick={() => setFollowMode('cursor')}
                            style={{
                                flex: 1,
                                padding: 'clamp(6px, 0.8vh, 8px) 4px',
                                fontSize: 'clamp(9px, 1.2vh, 11px)',
                                fontWeight: 600,
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                backgroundColor: followMode === 'cursor' ? (isDark ? '#2563EB' : '#1D4ED8') : 'transparent',
                                color: followMode === 'cursor' ? '#F8FAFC' : (isDark ? '#94A3B8' : '#64748B'),
                                transition: 'all 0.3s ease'
                            }}
                        >
                            Al Señalar
                        </button>
                    </div>
                </div>

                {/* 4. Cuadro donde se muestra el numero de dia, tipo de dia y el par o numeral y glifo */}
                <div id="details-card" style={{
                    backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
                    borderRadius: '14px',
                    padding: '1.2vh 1vw',
                    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                    flex: '1 1 30%',
                    minHeight: '150px',
                    maxHeight: '250px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxSizing: 'border-box',
                    transition: 'all 0.3s ease'
                }}>
                    {activeDayData ? (
                        <div id="details-content" style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                            {/* Badges superiores: Número de día, Toro, Año, Tipo */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px', marginBottom: '0.4vh' }}>
                                <span style={{
                                    fontSize: 'clamp(10px, 1.1vh, 12px)',
                                    fontWeight: 800,
                                    backgroundColor: isDark ? '#334155' : '#E2E8F0',
                                    padding: '2px 8px',
                                    borderRadius: '10px',
                                    color: isDark ? '#38BDF8' : '#2563EB',
                                    fontFamily: 'monospace'
                                }}>
                                    Día {activeDayData.day}
                                </span>
                                <span style={{
                                    fontSize: 'clamp(9px, 1vh, 11px)',
                                    fontWeight: 700,
                                    textTransform: 'uppercase',
                                    padding: '2px 8px',
                                    borderRadius: '10px',
                                    color: badgeStyle.color,
                                    backgroundColor: badgeStyle.bg
                                }}>
                                    {activeDayData.className}
                                </span>
                            </div>

                            {/* Subtítulo de ciclos (Toro y Año Solar) */}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: 'clamp(9px, 1.1vh, 11px)',
                                color: isDark ? '#94A3B8' : '#64748B',
                                borderBottom: isDark ? '1px dashed #334155' : '1px dashed #E2E8F0',
                                paddingBottom: '3px',
                                marginBottom: '4px'
                            }}>
                                <span>Toro {activeDayData.toro}/73 · d.{activeDayData.diaToro}/260</span>
                                <span>Año {activeDayData.anio}/52 · d.{activeDayData.diaAnio}/365</span>
                            </div>

                            {/* Visualización Dual: Pares (q, r) vs Numeral e Imagen */}
                            {currentRepresentation === 'numeros' ? (
                                <div className="visual-numeros" style={{ display: 'flex', gap: '8px', flexGrow: 1, alignItems: 'center' }}>
                                    <div style={{
                                        flex: 1,
                                        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                        border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                                        borderRadius: '8px',
                                        padding: '0.6vh 2px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        textAlign: 'center',
                                        justifyContent: 'center'
                                    }}>
                                        <span style={{ fontSize: 'clamp(2rem, 3.2vh, 2.4rem)', fontWeight: 800, color: isDark ? '#F87171' : '#DC2626', lineHeight: '1.1' }}>
                                            {activeDayData.q}
                                        </span>
                                        <span style={{ fontSize: 'clamp(8px, 1.1vh, 10px)', color: isDark ? '#94A3B8' : '#64748B', textTransform: 'uppercase' }}>
                                            módulo 13 (q)
                                        </span>
                                    </div>
                                    <div style={{
                                        flex: 1,
                                        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                        border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                                        borderRadius: '8px',
                                        padding: '0.6vh 2px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        textAlign: 'center',
                                        justifyContent: 'center'
                                    }}>
                                        <span style={{ fontSize: 'clamp(2rem, 3.2vh, 2.4rem)', fontWeight: 800, color: isDark ? '#34D399' : '#16A34A', lineHeight: '1.1' }}>
                                            {activeDayData.r}
                                        </span>
                                        <span style={{ fontSize: 'clamp(8px, 1.1vh, 10px)', color: isDark ? '#94A3B8' : '#64748B', textTransform: 'uppercase' }}>
                                            módulo 20 (r)
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="visual-imagenes" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', flexGrow: 1 }}>
                                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', width: '100%', flexGrow: 1, alignItems: 'center' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '45%' }}>
                                            <div style={{
                                                width: '100%',
                                                height: '8vh',
                                                minHeight: '35px',
                                                maxHeight: '75px',
                                                backgroundColor: isDark ? '#334155' : '#F1F5F9',
                                                border: isDark ? '1px solid #475569' : '1px solid #CBD5E1',
                                                borderRadius: '8px',
                                                padding: '2px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}>
                                                <img
                                                    src={getImagePath(activeDayData.q === 0 ? '13.png' : `${activeDayData.q}.png`)}
                                                    alt={`Numeral ${activeDayData.numeral}`}
                                                    style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                                                />
                                            </div>
                                            <span style={{ fontSize: 'clamp(10px, 1.1vh, 11px)', color: isDark ? '#94A3B8' : '#475569', marginTop: '2px', textAlign: 'center' }}>
                                                Num. {activeDayData.numeral}
                                            </span>
                                        </div>

                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '45%' }}>
                                            <div style={{
                                                width: '100%',
                                                height: '8vh',
                                                minHeight: '35px',
                                                maxHeight: '75px',
                                                backgroundColor: isDark ? '#334155' : '#F1F5F9',
                                                border: isDark ? '1px solid #475569' : '1px solid #CBD5E1',
                                                borderRadius: '8px',
                                                padding: '2px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}>
                                                <img
                                                    src={getImagePath(activeDayData.symFile)}
                                                    alt={`Signo ${activeDayData.symName}`}
                                                    style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                                                />
                                            </div>
                                            <span style={{ fontSize: 'clamp(10px, 1.1vh, 11px)', color: isDark ? '#94A3B8' : '#475569', marginTop: '2px', textAlign: 'center', textTransform: 'capitalize' }}>
                                                {activeDayData.symName}
                                            </span>
                                        </div>
                                    </div>

                                    <div style={{
                                        fontSize: 'clamp(13px, 1.5vh, 15px)',
                                        fontWeight: 800,
                                        color: isDark ? '#38BDF8' : '#2563EB',
                                        marginTop: '2px',
                                        textTransform: 'capitalize',
                                        textAlign: 'center'
                                    }}>
                                        {activeDayData.numeral} - {activeDayData.symName}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div style={{ color: isDark ? '#94A3B8' : '#475569', fontSize: '11px', textAlign: 'center' }}>
                            Usa los controles o interactúa con el modelo 3D para ver su recorrido.
                        </div>
                    )}
                </div>

                {/* 5. Trayectoria por Fecha (Meza / Caso usando cálculo de Calculadora) */}
                <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
                    <div style={{
                        fontSize: 'clamp(9px, 1.2vh, 11px)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: isDark ? '#94A3B8' : '#475569',
                        marginBottom: '0.3vh'
                    }}>
                        Trayectoria por Fecha
                    </div>
                    <div style={{
                        backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
                        border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                        borderRadius: '10px',
                        padding: '8px 10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                    }}>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-end' }}>
                            <div style={{ flex: 1.15, display: 'flex', flexDirection: 'column' }}>
                                <label style={{
                                    fontSize: '10px',
                                    fontWeight: 600,
                                    color: isDark ? '#94A3B8' : '#64748B',
                                    marginBottom: '2px'
                                }}>
                                    Fecha
                                </label>
                                <input
                                    type="date"
                                    value={fechaInput}
                                    onChange={(e) => setFechaInput(e.target.value)}
                                    style={{
                                        width: '100%',
                                        fontSize: '11px',
                                        padding: '4px 6px',
                                        borderRadius: '6px',
                                        border: isDark ? '1px solid #475569' : '1px solid #CBD5E1',
                                        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                        color: isDark ? '#F8FAFC' : '#0F172A',
                                        colorScheme: theme
                                    }}
                                />
                            </div>
                            <div style={{ flex: 0.85, display: 'flex', flexDirection: 'column' }}>
                                <label style={{
                                    fontSize: '10px',
                                    fontWeight: 600,
                                    color: isDark ? '#94A3B8' : '#64748B',
                                    marginBottom: '2px'
                                }}>
                                    Hora (opc.)
                                </label>
                                <input
                                    type="time"
                                    value={horaInput}
                                    onChange={(e) => setHoraInput(e.target.value)}
                                    style={{
                                        width: '100%',
                                        fontSize: '11px',
                                        padding: '4px 6px',
                                        borderRadius: '6px',
                                        border: isDark ? '1px solid #475569' : '1px solid #CBD5E1',
                                        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                        color: isDark ? '#F8FAFC' : '#0F172A',
                                        colorScheme: theme
                                    }}
                                />
                            </div>
                        </div>

                        <div style={{
                            fontSize: '9.5px',
                            color: isDark ? '#94A3B8' : '#64748B',
                            lineHeight: '1.2'
                        }}>
                            * Sin hora se usa la hora de inicio de día correspondiente.
                        </div>

                        <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                                onClick={() => handleVerFecha('meza')}
                                disabled={!fechaInput}
                                style={{
                                    flex: 1,
                                    padding: '6px 4px',
                                    backgroundColor: !fechaInput ? (isDark ? '#334155' : '#CBD5E1') : (isDark ? '#0284C7' : '#2563EB'),
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                    fontSize: '11px',
                                    cursor: fechaInput ? 'pointer' : 'not-allowed',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                Ver Meza
                            </button>
                            <button
                                onClick={() => handleVerFecha('caso')}
                                disabled={!fechaInput}
                                style={{
                                    flex: 1,
                                    padding: '6px 4px',
                                    backgroundColor: !fechaInput ? (isDark ? '#334155' : '#CBD5E1') : (isDark ? '#7C3AED' : '#6D28D9'),
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                    fontSize: '11px',
                                    cursor: fechaInput ? 'pointer' : 'not-allowed',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                Ver Caso
                            </button>
                        </div>

                        {fechaResultado && (
                            <div style={{
                                fontSize: '10px',
                                fontWeight: 600,
                                textAlign: 'center',
                                padding: '3px 6px',
                                borderRadius: '6px',
                                backgroundColor: isDark ? '#1E293B' : '#E2E8F0',
                                color: isDark ? '#38BDF8' : '#1E293B'
                            }}>
                                {fechaResultado.metodo}: Día {fechaResultado.day} · Año {fechaResultado.year}/52 ({fechaResultado.cal})
                            </div>
                        )}
                    </div>
                </div>

                {/* 6. Velocidad de Animación */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{
                        fontSize: 'clamp(9px, 1.2vh, 11px)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: isDark ? '#94A3B8' : '#475569',
                        marginBottom: '0.3vh'
                    }}>
                        Velocidad de Animación
                    </div>
                    <div style={{
                        backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
                        border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
                        borderRadius: '10px',
                        padding: 'clamp(4px, 0.8vh, 8px) 10px'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3vh' }}>
                            <span style={{ fontSize: 'clamp(9px, 1.1vh, 11px)', color: '#64748B', fontWeight: 600 }}>Intervalo:</span>
                            <span style={{ fontSize: 'clamp(9px, 1.1vh, 11px)', color: isDark ? '#38BDF8' : '#2563EB', fontWeight: 800 }}>
                                {speed} ms
                            </span>
                        </div>
                        <input
                            type="range"
                            min="20"
                            max="800"
                            step="20"
                            value={speed}
                            onChange={(e) => updatePlaySpeed(e.target.value)}
                            style={{ width: '100%', cursor: 'pointer', accentColor: isDark ? '#38BDF8' : '#2563EB' }}
                        />
                    </div>
                </div>

                {/* 6. Etiquetas de Coordenadas */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{
                        fontSize: 'clamp(9px, 1.2vh, 11px)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: isDark ? '#94A3B8' : '#475569',
                        marginBottom: '0.3vh'
                    }}>
                        Etiquetas de Coordenadas
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <button
                            onClick={() => toggleLabelsVisibility('none')}
                            style={{
                                width: '100%',
                                padding: 'clamp(4px, 0.7vh, 6px)',
                                fontSize: 'clamp(9px, 1.1vh, 11px)',
                                fontWeight: 600,
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                textAlign: 'left',
                                backgroundColor: labelsVisibility === 'none' ? (isDark ? '#2563EB' : '#1D4ED8') : (isDark ? '#0F172A' : '#F1F5F9'),
                                color: labelsVisibility === 'none' ? '#F8FAFC' : (isDark ? '#94A3B8' : '#64748B'),
                                transition: 'all 0.3s ease'
                            }}
                        >
                            • Ocultar Coordenadas
                        </button>
                        <button
                            onClick={() => toggleLabelsVisibility('highlights')}
                            style={{
                                width: '100%',
                                padding: 'clamp(4px, 0.7vh, 6px)',
                                fontSize: 'clamp(9px, 1.1vh, 11px)',
                                fontWeight: 600,
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                textAlign: 'left',
                                backgroundColor: labelsVisibility === 'highlights' ? (isDark ? '#2563EB' : '#1D4ED8') : (isDark ? '#0F172A' : '#F1F5F9'),
                                color: labelsVisibility === 'highlights' ? '#F8FAFC' : (isDark ? '#94A3B8' : '#64748B'),
                                transition: 'all 0.3s ease'
                            }}
                        >
                            • Mostrar Solo Destacados (Rumbos / Nemontemi)
                        </button>
                        <button
                            onClick={() => toggleLabelsVisibility('all')}
                            style={{
                                width: '100%',
                                padding: 'clamp(4px, 0.7vh, 6px)',
                                fontSize: 'clamp(9px, 1.1vh, 11px)',
                                fontWeight: 600,
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                textAlign: 'left',
                                backgroundColor: labelsVisibility === 'all' ? (isDark ? '#2563EB' : '#1D4ED8') : (isDark ? '#0F172A' : '#F1F5F9'),
                                color: labelsVisibility === 'all' ? '#F8FAFC' : (isDark ? '#94A3B8' : '#64748B'),
                                transition: 'all 0.3s ease'
                            }}
                        >
                            • Mostrar Todas
                        </button>
                    </div>
                </div>

                {/* Leyenda de Colores */}
                <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '4px',
                    fontSize: '10px',
                    color: isDark ? '#94A3B8' : '#64748B',
                    paddingTop: '4px',
                    borderTop: isDark ? '1px solid #334155' : '1px solid #E2E8F0'
                }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: FRACTAL_RUMBO_COLORS.tlahuiztlanpa }}></span> Oriente
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: FRACTAL_RUMBO_COLORS.huitztlanpa }}></span> Sur
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: FRACTAL_RUMBO_COLORS.cihuatlanpa }}></span> Poniente
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: FRACTAL_RUMBO_COLORS.mictlanpa }}></span> Norte
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: FRACTAL_RUMBO_COLORS.nemontemi }}></span> Nemontemi
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: FRACTAL_RUMBO_COLORS.inicio_anio }}></span> Inicio Año
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#94A3B8' }}></span> Día Regular
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '12px', height: '1.5px', backgroundColor: 'rgba(148, 163, 184, 0.65)' }}></span> Div. Toros
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '12px', height: '2px', backgroundColor: isDark ? '#CBD5E1' : '#94A3B8' }}></span> Toros 1,3,5.. (Gris Claro)
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '12px', height: '2px', backgroundColor: isDark ? '#475569' : '#1E293B' }}></span> Toros 2,4,6.. (Gris Oscuro)
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span style={{ width: '12px', height: '2.5px', backgroundColor: '#9333EA' }}></span> Recorrido Nemontemi
                    </span>
                </div>
            </div>
        </div>
    );
};

export default Fractal;
