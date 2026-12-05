import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  FileJson,
  Plus,
  Trash2,
  Upload,
  ClipboardPaste,
} from 'lucide-react';
import { Card, CardCategory, CEFRLevel, Deck } from '../types/game';
import { deckToCsv, parseCsvToDeck, parseQuickPaste } from '../utils/storage';

interface DeckBuilderScreenProps {
  customDecks: Deck[];
  onSaveCustomDecks: (decks: Deck[]) => void;
  onBackToLobby: () => void;
}

const EMOJI_CHOICES = ['📝', '📚', '🎓', '📘', '⚙️', '💬', '🌍', '🩺', '🔥', '✨'];
const ACCENT_CHOICES = ['#2563EB', '#D97706', '#0F8A5F', '#E64A33', '#7C3AED', '#DB2777'];

export const DeckBuilderScreen: React.FC<DeckBuilderScreenProps> = ({
  customDecks,
  onSaveCustomDecks,
  onBackToLobby,
}) => {
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(
    customDecks[0]?.id ?? null
  );
  const [pasteText, setPasteText] = useState('');
  const [pasteLevel, setPasteLevel] = useState<CEFRLevel>('B1');
  const [pasteCategory, setPasteCategory] = useState<CardCategory>('vocabulary');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedDeck = customDecks.find((d) => d.id === selectedDeckId) ?? null;

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3200);
  };

  const createDeck = () => {
    const newDeck: Deck = {
      id: `custom-${Date.now()}`,
      name: `Lesson Deck ${customDecks.length + 1}`,
      description: 'Custom Vocabulary, Grammar & Speaking cards for class',
      emoji: EMOJI_CHOICES[customDecks.length % EMOJI_CHOICES.length],
      accent: ACCENT_CHOICES[customDecks.length % ACCENT_CHOICES.length],
      isCustom: true,
      cards: [],
    };
    const next = [newDeck, ...customDecks];
    onSaveCustomDecks(next);
    setSelectedDeckId(newDeck.id);
    showToast('Created new custom deck!');
  };

  const updateDeck = (deckId: string, patch: Partial<Deck>) => {
    onSaveCustomDecks(customDecks.map((d) => (d.id === deckId ? { ...d, ...patch } : d)));
  };

  const deleteDeck = (deckId: string) => {
    const next = customDecks.filter((d) => d.id !== deckId);
    onSaveCustomDecks(next);
    if (selectedDeckId === deckId) {
      setSelectedDeckId(next[0]?.id ?? null);
    }
    showToast('Deleted custom deck.');
  };

  const addBlankCard = () => {
    if (!selectedDeck) return;
    const blank: Card = {
      id: `${selectedDeck.id}-c-${Date.now()}`,
      category: 'vocabulary',
      subjectPreview: 'Define the Word',
      target: '',
      prompt: '',
      cefr: 'B1',
      answer: '',
      example: '',
      deckId: selectedDeck.id,
    };
    updateDeck(selectedDeck.id, { cards: [blank, ...selectedDeck.cards] });
  };

  const updateCard = (cardId: string, patch: Partial<Card>) => {
    if (!selectedDeck) return;
    updateDeck(selectedDeck.id, {
      cards: selectedDeck.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
    });
  };

  const deleteCard = (cardId: string) => {
    if (!selectedDeck) return;
    updateDeck(selectedDeck.id, {
      cards: selectedDeck.cards.filter((c) => c.id !== cardId),
    });
  };

  const handleQuickPaste = () => {
    if (!selectedDeck || !pasteText.trim()) return;
    const parsed = parseQuickPaste(pasteText, selectedDeck.id, pasteLevel, pasteCategory);
    if (parsed.length === 0) return;
    updateDeck(selectedDeck.id, { cards: [...parsed, ...selectedDeck.cards] });
    setPasteText('');
    showToast(`Added ${parsed.length} card${parsed.length === 1 ? '' : 's'}!`);
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    if (!selectedDeck) return;
    const slug = selectedDeck.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'deck';
    triggerDownload(JSON.stringify(selectedDeck, null, 2), `${slug}.json`, 'application/json');
    showToast('Exported JSON deck.');
  };

  const exportCsv = () => {
    if (!selectedDeck) return;
    const slug = selectedDeck.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'deck';
    triggerDownload(deckToCsv(selectedDeck), `${slug}.csv`, 'text/csv;charset=utf-8;');
    showToast('Exported CSV deck.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      let importedDeck: Deck;

      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        const deckId = `custom-${Date.now()}`;
        const rawCards = Array.isArray(parsed.cards) ? parsed.cards : [];
        importedDeck = {
          id: deckId,
          name: parsed.name || file.name.replace(/\.json$/i, ''),
          description: parsed.description || 'Imported JSON deck',
          emoji: parsed.emoji || '📚',
          accent: parsed.accent || '#2563EB',
          isCustom: true,
          cards: rawCards.map((c: Partial<Card>, idx: number) => ({
            id: `${deckId}-c-${idx}`,
            category: c.category || 'vocabulary',
            subjectPreview: c.subjectPreview || 'Lesson Topic',
            target: c.target || `Card ${idx + 1}`,
            prompt: c.prompt || c.target || '',
            cefr: c.cefr || 'B1',
            answer: c.answer || '',
            example: c.example || '',
            deckId,
          })),
        };
      } else {
        importedDeck = parseCsvToDeck(text, file.name);
      }

      const next = [importedDeck, ...customDecks];
      onSaveCustomDecks(next);
      setSelectedDeckId(importedDeck.id);
      showToast(`Imported "${importedDeck.name}" (${importedDeck.cards.length} cards)!`);
    } catch {
      showToast('Could not parse file. Please check JSON or CSV format.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="page-container">
      <div className="lobby-hero">
        <div>
          <h1>Custom Lesson Deck Builder</h1>
          <p>
            Create your own <strong>Vocabulary</strong>, <strong>Grammar</strong>, and{' '}
            <strong>Speaking</strong> cards with custom Subject Previews!
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,.txt"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
          <button className="btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={16} />
            Import JSON / CSV
          </button>
          <button className="btn btn-primary" onClick={onBackToLobby}>
            <ArrowLeft size={16} />
            Back to Home
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className="card-panel"
          style={{
            background: '#d1fae5',
            padding: '0.75rem 1.1rem',
            marginBottom: '1rem',
            fontWeight: 800,
          }}
        >
          ✓ {statusMsg}
        </div>
      )}

      <div className="builder-layout">
        <div className="card-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <div className="section-heading" style={{ marginBottom: '0.2rem' }}>
            <span>Your Custom Decks</span>
            <button className="btn btn-sm btn-primary" onClick={createDeck}>
              <Plus size={14} />
              New
            </button>
          </div>

          {customDecks.length === 0 ? (
            <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', padding: '0.5rem 0' }}>
              No custom decks yet. Click <strong>New</strong> or import a CSV/JSON file!
            </div>
          ) : (
            customDecks.map((deck) => (
              <button
                key={deck.id}
                type="button"
                className={`deck-sidebar-item ${deck.id === selectedDeckId ? 'active' : ''}`}
                onClick={() => setSelectedDeckId(deck.id)}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {deck.emoji} {deck.name}
                </span>
                <span className="pill" style={{ fontSize: '0.72rem' }}>
                  {deck.cards.length}
                </span>
              </button>
            ))
          )}
        </div>

        {!selectedDeck ? (
          <div className="card-panel" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>
              Create or Import a Custom Lesson Deck
            </h2>
            <p style={{ color: 'var(--ink-muted)', maxWidth: '44ch', margin: '0 auto 1.25rem' }}>
              Add today&apos;s lesson vocabulary, grammar rewrites, or speaking scenarios in seconds!
            </p>
            <button className="btn btn-primary btn-lg" onClick={createDeck}>
              <Plus size={18} />
              Create First Custom Deck
            </button>
          </div>
        ) : (
          <div className="lobby-stack">
            <div className="card-panel">
              <div className="section-heading">
                <span>Deck Details</span>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button className="btn btn-sm" onClick={exportCsv}>
                    <FileSpreadsheet size={14} />
                    Export CSV
                  </button>
                  <button className="btn btn-sm" onClick={exportJson}>
                    <FileJson size={14} />
                    Export JSON
                  </button>
                  <button
                    className="btn btn-sm btn-crimson"
                    onClick={() => deleteDeck(selectedDeck.id)}
                  >
                    <Trash2 size={14} />
                    Delete Deck
                  </button>
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '0.75rem' }}>
                <div>
                  <label className="setting-sub" style={{ fontWeight: 700, display: 'block', marginBottom: 4 }}>
                    DECK NAME
                  </label>
                  <input
                    className="input-field"
                    value={selectedDeck.name}
                    onChange={(e) => updateDeck(selectedDeck.id, { name: e.target.value })}
                    placeholder="e.g., Class 13 — Head to Toe"
                  />
                </div>
                <div>
                  <label className="setting-sub" style={{ fontWeight: 700, display: 'block', marginBottom: 4 }}>
                    DESCRIPTION
                  </label>
                  <input
                    className="input-field"
                    value={selectedDeck.description}
                    onChange={(e) => updateDeck(selectedDeck.id, { description: e.target.value })}
                    placeholder="Short description..."
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span className="setting-sub" style={{ fontWeight: 700, marginRight: 4 }}>
                  ICON:
                </span>
                {EMOJI_CHOICES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`btn btn-sm ${selectedDeck.emoji === em ? 'btn-primary' : ''}`}
                    onClick={() => updateDeck(selectedDeck.id, { emoji: em })}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div className="card-panel">
              <div className="section-heading">
                <div className="section-heading-left">
                  <ClipboardPaste size={18} />
                  <span>Quick-Paste Cards</span>
                </div>
              </div>
              <p className="setting-sub" style={{ marginTop: 0, marginBottom: '0.65rem' }}>
                Paste plain words (1 per line) OR use pipes:{' '}
                <code>Subject Preview | Title | Prompt | Answer | Example | vocabulary/grammar/speaking | CEFR</code>
              </p>

              <textarea
                className="input-field"
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={
                  'Passive Voice | Rewrite in Passive | Turn into passive: "Someone stole my bike." | My bike was stolen. | | grammar | B1\nAt the Doctor | Explain a Sprained Ankle | Tell the doctor how you hurt your ankle! | | | speaking | B1\nStubborn'
                }
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem', marginBottom: '0.7rem' }}
              />

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <select
                    className="input-field"
                    style={{ width: 'auto' }}
                    value={pasteCategory}
                    onChange={(e) => setPasteCategory(e.target.value as CardCategory)}
                  >
                    <option value="vocabulary">Default: 📘 Vocabulary</option>
                    <option value="grammar">Default: ⚙️ Grammar</option>
                    <option value="speaking">Default: 💬 Speaking</option>
                  </select>
                  <select
                    className="input-field"
                    style={{ width: 'auto' }}
                    value={pasteLevel}
                    onChange={(e) => setPasteLevel(e.target.value as CEFRLevel)}
                  >
                    <option value="A2">Default: A2</option>
                    <option value="B1">Default: B1</option>
                    <option value="B2">Default: B2</option>
                    <option value="C1">Default: C1</option>
                  </select>
                </div>

                <button
                  className="btn btn-emerald"
                  disabled={!pasteText.trim()}
                  onClick={handleQuickPaste}
                >
                  <Download size={16} />
                  Add Pasted Cards
                </button>
              </div>
            </div>

            <div className="card-panel">
              <div className="section-heading">
                <span>Cards in Deck ({selectedDeck.cards.length})</span>
                <button className="btn btn-sm btn-primary" onClick={addBlankCard}>
                  <Plus size={14} />
                  Add Blank Card
                </button>
              </div>

              {selectedDeck.cards.length === 0 ? (
                <div style={{ color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
                  No cards yet — paste above or click <strong>Add Blank Card</strong>.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  {selectedDeck.cards.map((card) => (
                    <div className="card-editor-row" key={card.id}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                        <div className="form-grid-2">
                          <input
                            className="input-field"
                            value={card.subjectPreview}
                            onChange={(e) =>
                              updateCard(card.id, { subjectPreview: e.target.value })
                            }
                            placeholder="Subject Preview (shown BEFORE click, e.g., Passive Voice)..."
                          />
                          <div style={{ display: 'flex', gap: '0.45rem' }}>
                            <select
                              className="input-field"
                              value={card.category}
                              onChange={(e) =>
                                updateCard(card.id, { category: e.target.value as CardCategory })
                              }
                            >
                              <option value="vocabulary">📘 Vocabulary</option>
                              <option value="grammar">⚙️ Grammar</option>
                              <option value="speaking">💬 Speaking</option>
                            </select>
                            <select
                              className="input-field"
                              style={{ width: '92px' }}
                              value={card.cefr}
                              onChange={(e) =>
                                updateCard(card.id, { cefr: e.target.value as CEFRLevel })
                              }
                            >
                              <option value="A2">A2</option>
                              <option value="B1">B1</option>
                              <option value="B2">B2</option>
                              <option value="C1">C1</option>
                            </select>
                          </div>
                        </div>

                        <input
                          className="input-field"
                          value={card.target}
                          onChange={(e) => updateCard(card.id, { target: e.target.value })}
                          placeholder="Card Title / Target Word (shown AFTER click)..."
                        />

                        <textarea
                          className="input-field"
                          rows={2}
                          value={card.prompt}
                          onChange={(e) => updateCard(card.id, { prompt: e.target.value })}
                          placeholder="Full question or speaking prompt..."
                        />

                        <div className="form-grid-2">
                          <input
                            className="input-field"
                            value={card.answer}
                            onChange={(e) => updateCard(card.id, { answer: e.target.value })}
                            placeholder="Answer key / definition (optional)..."
                          />
                          <input
                            className="input-field"
                            value={card.example}
                            onChange={(e) => updateCard(card.id, { example: e.target.value })}
                            placeholder="Example sentence or sample response (optional)..."
                          />
                        </div>
                      </div>

                      <button
                        className="btn btn-sm btn-ghost"
                        onClick={() => deleteCard(card.id)}
                        title="Delete card"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
