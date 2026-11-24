import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../../context/ThemeContext'
const MenuLat = () => {
    const location = useLocation()
    const [isOpen, setIsOpen] = useState(false)
    const { theme, toggleTheme } = useTheme()
    const isDark = theme === 'dark'
    const isActive = (path) => location.pathname === path
    const menuItems = [
        { path: '/', label: 'INICIO' },
        { path: '/conversor', label: 'CONVERSOR' },
        { path: '/inverso', label: 'INVERSO' },
        { path: '/tablero', label: 'TABLERO' },
        { path: '/calculadora', label: 'CALCULADORA' },
        { path: '/toro', label: 'TORO' },
        { path: '/selenoide', label: 'SELENOIDE' }
    ]
    return (
        <>
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    position: 'absolute',
                    top: '12px',
                    left: '12px',
                    zIndex: 1100,
                    backgroundColor: isDark ? '#0160b9e7' : '#011b4aff',
                    color: isDark ? '#005cb8ff' : '#0F172A',
                    border: isDark ? '1px solid #005cb8ff' : '1px solid #011a4ac8',
                    borderRadius: '8px',
                    width: '42px',
                    height: '42px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: 'pointer',
                    boxShadow: isDark ? '0 4px 12px rgba(0, 0, 0, 0.3)' : '0 4px 12px rgba(0, 0, 0, 0.1)',
                    transition: 'all 0.3s ease'
                }}
                title={isOpen ? "Cerrar menú" : "Abrir menú"}
            >
                <span style={{ width: '22px', height: '2px', backgroundColor: isDark ? '#F8FAFC' : '#F8FAFC', transition: '0.3s', transform: isOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none' }}></span>
                <span style={{ width: '22px', height: '2px', backgroundColor: isDark ? '#F8FAFC' : '#F8FAFC', transition: '0.3s', opacity: isOpen ? 0 : 1 }}></span>
                <span style={{ width: '22px', height: '2px', backgroundColor: isDark ? '#F8FAFC' : '#F8FAFC', transition: '0.3s', transform: isOpen ? 'rotate(-45deg) translate(5px, -5px)' : 'none' }}></span>
            </button>
            {isOpen && (
                <div
                    onClick={() => setIsOpen(false)}
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        backgroundColor: isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(15, 23, 42, 0.2)',
                        backdropFilter: 'blur(2px)',
                        zIndex: 999,
                        transition: 'opacity 0.3s'
                    }}
                />
            )}
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '280px',
                    height: '100%',
                    backgroundColor: isDark ? '#0160b9e7' : '#00205bc8',
                    borderRight: isDark ? '1px solid #0160b9e7' : '1px solid #1E293B',
                    padding: '76px 16px 20px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    boxSizing: 'border-box',
                    overflowY: 'auto',
                    boxShadow: isOpen ? (isDark ? '8px 0 24px rgba(0, 0, 0, 0.5)' : '8px 0 24px rgba(0, 0, 0, 0.1)') : 'none',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: isOpen ? 'translateX(0)' : 'translateX(-280px)',
                    zIndex: 1000
                }}
            >
                <div style={{ marginBottom: '24px', paddingLeft: '8px' }}>
                    <span style={{ fontSize: '10px', color: isDark ? '#29394fff' : '#38BDF8', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase' }}>MENÚ</span>
                </div>
                <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {menuItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            onClick={() => setIsOpen(false)}
                            style={{
                                display: 'block',
                                padding: '12px 16px',
                                borderRadius: '8px',
                                textDecoration: 'none',
                                fontFamily: 'Verdana',
                                fontSize: '14px',
                                fontWeight: isActive(item.path) ? '700' : '500',
                                color: isActive(item.path) ? (isDark ? '#29394fff' : '#38BDF8') : (isDark ? '#e3e7ecff' : '#ffffffff'),
                                backgroundColor: isActive(item.path) ? (isDark ? '#EFF6FF' : '#29394fff') : 'transparent',
                                borderLeft: isActive(item.path) ? (isDark ? '4px solid #29394fff' : '4px solid #38BDF8') : '4px solid transparent',
                                transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                                if (!isActive(item.path)) {
                                    e.currentTarget.style.color = isDark ? '#f7f7f7ff' : '#0F172A';
                                    e.currentTarget.style.backgroundColor = isDark ? '#29394fff' : '#EFF6FF';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (!isActive(item.path)) {
                                    e.currentTarget.style.color = isDark ? '#e3e7ecff' : '#e3e7ecff';
                                    e.currentTarget.style.backgroundColor = 'transparent';
                                }
                            }}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>
                <div style={{ marginTop: 'auto', paddingTop: '20px', display: 'flex', justifyContent: 'center' }}>
                    <button
                        onClick={toggleTheme}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            width: '100%',
                            padding: '10px 16px',
                            borderRadius: '8px',
                            border: isDark ? '1px solid #334155' : '1px solid #CBD5E1',
                            backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                            color: isDark ? '#F8FAFC' : '#0F172A',
                            fontWeight: '600',
                            fontSize: '13px',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            fontFamily: 'Arial, sans-serif'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = isDark ? '#29394fff' : '#E2E8F0';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = isDark ? '#1E293B' : '#F1F5F9';
                        }}
                    >
                        {isDark ? (
                            <>
                                <i className="bi bi-sun-fill" style={{ color: '#FBBF24' }}></i> Tema Claro
                            </>
                        ) : (
                            <>
                                <i className="bi bi-moon-stars-fill" style={{ color: '#4F46E5' }}></i> Tema Oscuro
                            </>
                        )}
                    </button>
                </div>
            </div>
        </>
    )
}
export default MenuLat
