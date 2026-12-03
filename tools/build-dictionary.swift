// Builds game/assets/words.txt, KINDLING's word list, from the system word list
// (/usr/share/dict/words, Webster's Second) plus inflections it generates (plurals, -ed, -ing,
// -er, -est), keeping only the forms macOS's own English spell checker accepts.
//
//   swift tools/build-dictionary.swift
//
// The output is a handful of long lines, one per tier and word length:
//   core <len> word word word ...   words the spell checker knows: used for hints and counts
//   extra <len> word word ...       older dictionary words it does not know: still accepted
// so the file stays small in lines and needs no parsing beyond split(" ").
import AppKit
import Foundation

let minLength = 3
let maxLength = 10
let source = "/usr/share/dict/words"
let outPath = "game/assets/words.txt"

let checker = NSSpellChecker.shared
_ = checker.setLanguage("en_US")

func isKnown(_ word: String) -> Bool {
  let range = checker.checkSpelling(of: word, startingAt: 0, language: "en_US", wrap: false,
                                    inSpellDocumentWithTag: 0, wordCount: nil)
  return range.location == NSNotFound
}

let vowels: Set<Character> = ["a", "e", "i", "o", "u"]

func isVowel(_ c: Character) -> Bool { vowels.contains(c) }

/// Consonant-vowel-consonant ending (stop, plan): the final consonant doubles before -ed/-ing/-er.
func endsCVC(_ w: [Character]) -> Bool {
  guard w.count >= 3 else { return false }
  let a = w[w.count - 3], b = w[w.count - 2], c = w[w.count - 1]
  return !isVowel(a) && isVowel(b) && !isVowel(c) && !"wxy".contains(c)
}

/// Every inflected form worth asking the spell checker about.
func inflections(of word: String) -> [String] {
  let w = Array(word)
  guard let last = w.last else { return [] }
  let stem = String(w.dropLast())
  var out: [String] = []
  // plural / third person
  if word.hasSuffix("s") || word.hasSuffix("x") || word.hasSuffix("z") || word.hasSuffix("ch") || word.hasSuffix("sh") {
    out.append(word + "es")
  } else if last == "y" && w.count > 1 && !isVowel(w[w.count - 2]) {
    out.append(stem + "ies")
  } else {
    out.append(word + "s")
  }
  // past, present participle, comparative, superlative, agent
  if last == "e" {
    out += [word + "d", stem + "ing", word + "r", word + "st"]
  } else if last == "y" && w.count > 1 && !isVowel(w[w.count - 2]) {
    out += [stem + "ied", word + "ing", stem + "ier", stem + "iest"]
  } else {
    out += [word + "ed", word + "ing", word + "er", word + "est"]
    if endsCVC(w) {
      let d = word + String(last)
      out += [d + "ed", d + "ing", d + "er", d + "est"]
    }
  }
  return out
}

func isPlainWord(_ w: String) -> Bool {
  w.count >= 2 && w.count <= maxLength && w.allSatisfy { $0 >= "a" && $0 <= "z" }
}

/// Webster's Second misses some everyday words (box, for one): ask the spell checker's own
/// completion lexicon for the words behind every two- and three-letter prefix to fill the gaps.
func completedWords() -> Set<String> {
  let letters = Array("abcdefghijklmnopqrstuvwxyz")
  var found = Set<String>()
  var prefixes: [String] = []
  for a in letters { for b in letters { prefixes.append(String([a, b])); for c in letters { prefixes.append(String([a, b, c])) } } }
  for p in prefixes {
    let got = checker.completions(forPartialWordRange: NSRange(location: 0, length: p.count), in: p,
                                  language: "en_US", inSpellDocumentWithTag: 0) ?? []
    for w in got where isPlainWord(w) { found.insert(w) }
  }
  return found
}

let text = try String(contentsOfFile: source, encoding: .utf8)
var baseWords = Set(text.split(separator: "\n").map(String.init).filter(isPlainWord))
let completed = completedWords()
print("completion lexicon added \(completed.subtracting(baseWords).count) words")
baseWords.formUnion(completed)
let base = baseWords.sorted()

var core = Set<String>()
var extra = Set<String>()
var common = Set<String>()
for w in base where w.count >= minLength {
  if isKnown(w) { core.insert(w) } else { extra.insert(w) }
}
let baseSet = Set(base)
for w in base where w.count <= maxLength - 1 {
  for f in inflections(of: w) where f.count >= minLength && f.count <= maxLength && !baseSet.contains(f) {
    if !core.contains(f) && isKnown(f) {
      core.insert(f)
      if completed.contains(w) { common.insert(f) }
    }
  }
}
// Everyday words: what the completion lexicon offers, the forms of those words, and nothing else.
for w in completed where core.contains(w) { common.insert(w) }
core.subtract(common)

var lines = ["# KINDLING word list: built by tools/build-dictionary.swift from /usr/share/dict/words and macOS's English spell checker. common: everyday words for hints; core: counted; extra: accepted too."]
for tier in [("common", common), ("core", core), ("extra", extra)] {
  for n in minLength...maxLength {
    let words = tier.1.filter { $0.count == n }.sorted()
    if !words.isEmpty { lines.append("\(tier.0) \(n) " + words.joined(separator: " ")) }
  }
}
try (lines.joined(separator: "\n") + "\n").write(toFile: outPath, atomically: true, encoding: .utf8)
print("core \(core.count) words, extra \(extra.count) words -> \(outPath)")
