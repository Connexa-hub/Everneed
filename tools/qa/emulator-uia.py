#!/usr/bin/env python3
"""Fail-closed selectors for Everneed's live Android WebView accessibility tree.

Canonical shopper tabs are defined in js/app.js chrome(v): Home, Shop, Cart,
and either Me (guest) or Settings (signed-in). This intentionally does not
invent or assert a 12-tab route set.
"""
from __future__ import annotations
import argparse
import re
import sys
import xml.etree.ElementTree as ET

TAB_ORDER = ("Home", "Shop", "Cart")
FOURTH_TAB = ("Me", "Settings")
ONBOARDING_LABELS = ("Skip", "Start shopping")
BOUNDS_RE = re.compile(r"^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$")

class SelectorError(ValueError):
    pass

def load_root(path):
    try:
        return ET.parse(path).getroot()
    except (OSError, ET.ParseError) as exc:
        raise SelectorError(f"cannot read UIAutomator hierarchy {path}: {exc}") from exc

def bounds(node):
    match = BOUNDS_RE.fullmatch(node.get("bounds", ""))
    if not match:
        raise SelectorError(f"node has missing/invalid bounds: {node.attrib}")
    left, top, right, bottom = map(int, match.groups())
    if right <= left or bottom <= top:
        raise SelectorError(f"node has empty/inverted bounds: {node.get('bounds')}")
    return left, top, right, bottom

def labels(node):
    return {" ".join(value.split()) for value in (node.get("text", ""), node.get("content-desc", "")) if value and value.strip()}

def is_visible(node):
    return node.get("visible-to-user", "true").lower() != "false"

def candidates(root, label, clickable=True):
    found = []
    for node in root.iter("node"):
        if label not in labels(node) or not is_visible(node):
            continue
        if clickable and node.get("clickable", "false").lower() != "true":
            continue
        bounds(node)
        found.append(node)
    return found

def unique_clickable(root, label):
    found = candidates(root, label)
    if len(found) != 1:
        raise SelectorError(f"expected exactly one visible clickable UIA node labelled {label!r}; found {len(found)}")
    return found[0]

def tab_nodes(root):
    selected = [(label, unique_clickable(root, label)) for label in TAB_ORDER]
    fourth = [label for label in FOURTH_TAB if candidates(root, label)]
    if len(fourth) != 1:
        raise SelectorError("expected exactly one fourth shopper tab: Me (guest) or Settings (signed-in); found " + repr(fourth))
    selected.append((fourth[0], unique_clickable(root, fourth[0])))
    if len(selected) != 4 or len({label for label, _ in selected}) != 4:
        raise SelectorError("shopper navigation must expose exactly four canonical tabs")
    return selected

def center(node):
    left, top, right, bottom = bounds(node)
    return (left + right) // 2, (top + bottom) // 2

def tap_target(root, label):
    if label in (*TAB_ORDER, *FOURTH_TAB):
        node = dict(tab_nodes(root)).get(label)
        if node is None:
            raise SelectorError(f"tab {label!r} is not present in the canonical four-tab navigation")
    elif label in ONBOARDING_LABELS:
        node = unique_clickable(root, label)
    else:
        raise SelectorError(f"unsupported UI target {label!r}")
    return center(node)

def onboarding_target(root):
    """Resolve onboarding before tabs; NONE only when canonical tabs are visible."""
    for label in ONBOARDING_LABELS:  # Skip first; Start shopping is the fallback.
        found = candidates(root, label)
        if found:
            unique_clickable(root, label)
            return label
    tab_nodes(root)
    return "NONE"

def assert_onboarding_cleared(root):
    remaining = [label for label in ONBOARDING_LABELS if candidates(root, label)]
    if remaining:
        raise SelectorError("onboarding controls remain visible after action: " + repr(remaining))
    return tab_nodes(root)

def verify_selected(root, label):
    node = unique_clickable(root, label)
    state = any(node.get(key, "false").lower() == "true" for key in ("selected", "focused", "checked"))
    if not state:
        raise SelectorError(f"tab {label!r} remains visible but UIAutomator does not report it selected/focused/checked")

def swipe_coordinates(root):
    scrollable = []
    for node in root.iter("node"):
        if node.get("scrollable", "false").lower() != "true" or not is_visible(node):
            continue
        rect = bounds(node)
        left, top, right, bottom = rect
        scrollable.append(((right-left)*(bottom-top), rect))
    if not scrollable:
        raise SelectorError("no visible UIAutomator scrollable node with bounds")
    scrollable.sort(key=lambda item: item[0], reverse=True)
    if len(scrollable) > 1 and scrollable[0][0] == scrollable[1][0]:
        raise SelectorError("ambiguous largest scrollable UIAutomator bounds")
    _, (left, top, right, bottom) = scrollable[0]
    width, height = right-left, bottom-top
    if width < 80 or height < 200:
        raise SelectorError("scrollable UIAutomator bounds are too small for a meaningful swipe")
    x = left + width // 2
    return x, top + (height*3)//4, x, top + height//4

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("tabs", "tap", "onboarding", "verify", "swipe"))
    parser.add_argument("xml")
    parser.add_argument("label", nargs="?")
    args = parser.parse_args()
    try:
        root = load_root(args.xml)
        if args.action == "tabs":
            for label, _ in tab_nodes(root):
                print(label)
        elif args.action == "tap":
            if not args.label:
                raise SelectorError("tap requires a label")
            print(*tap_target(root, args.label))
        elif args.action == "onboarding":
            label = onboarding_target(root)
            if label == "NONE":
                print("NONE")
            else:
                x, y = tap_target(root, label)
                # Tab-delimited fields preserve the two-word "Start shopping"
                # label as one field for the shell caller.
                print(f"{label}\\t{x}\\t{y}")
        elif args.action == "verify":
            if not args.label:
                raise SelectorError("verify requires a label")
            verify_selected(root, args.label)
            print(f"PASS selected tab: {args.label}")
        else:
            print(*swipe_coordinates(root))
    except SelectorError as exc:
        print(f"UIA selector error: {exc}", file=sys.stderr)
        return 2
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
