import React, { useState, useEffect, useRef } from 'react'

export function LocationAutocomplete({ value, onChange, placeholder = "Enter location..." }) {
  const [query, setQuery] = useState(value || '')
  const [suggestions, setSuggestions] = useState([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const inputRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    setQuery(value || '')
  }, [value])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (query.length < 2) {
        setSuggestions([])
        setIsOpen(false)
        return
      }
      
      setIsLoading(true)
      try {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
        const response = await fetch(`${API_URL}/geocode/suggest?q=${encodeURIComponent(query)}`)
        const data = await response.json()
        setSuggestions(data.suggestions || [])
        setIsOpen(data.suggestions?.length > 0)
        setHighlightedIndex(-1)
      } catch (err) {
        console.error('Geocode error:', err)
        setSuggestions([])
      } finally {
        setIsLoading(false)
      }
    }

    const timeoutId = setTimeout(fetchSuggestions, 200)
    return () => clearTimeout(timeoutId)
  }, [query])

  const handleSelect = (suggestion) => {
    setQuery(suggestion.name)
    onChange(suggestion.name, suggestion.latitude, suggestion.longitude)
    setIsOpen(false)
    setHighlightedIndex(-1)
    inputRef.current?.blur()
  }

  const handleKeyDown = (e) => {
    if (!isOpen) return
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setHighlightedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev))
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : prev))
        break
      case 'Enter':
        e.preventDefault()
        if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
          handleSelect(suggestions[highlightedIndex])
        }
        break
      case 'Escape':
        setIsOpen(false)
        break
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          if (e.target.value.length >= 2) {
            setIsOpen(true)
          }
        }}
        onFocus={() => query.length >= 2 && setIsOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full bg-transparent border-b border-dashed border-[#9a9a8a] pb-2 outline-none focus:border-[#2a2a2a]"
        style={{ fontFamily: 'Courier Prime, monospace' }}
      />
      
      {isOpen && suggestions.length > 0 && (
        <div 
          className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#9a9a8a] rounded-lg z-[100] max-h-60 overflow-y-auto"
          style={{ boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)' }}
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              type="button"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                handleSelect(suggestion)
              }}
              className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                index === highlightedIndex
                  ? 'bg-[#2a2a2a] text-[#F1EEE3]'
                  : 'bg-white text-[#2a2a2a] hover:bg-[#2a2a2a] hover:text-[#F1EEE3]'
              }`}
              style={{ fontFamily: 'Courier Prime, monospace', display: 'block' }}
            >
              <div className="flex justify-between items-center">
                <span>{suggestion.name}</span>
                <span className="text-xs opacity-50">{suggestion.type}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
