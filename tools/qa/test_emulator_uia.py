import importlib.util
import pathlib
import unittest
import xml.etree.ElementTree as ET

MODULE_PATH = pathlib.Path(__file__).with_name("emulator-uia.py")
SPEC = importlib.util.spec_from_file_location("emulator_uia", MODULE_PATH)
uia = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(uia)


def node(label, bounds, *, clickable="true", selected="false", scrollable="false"):
    return (
        f'<node text="{label}" content-desc="" clickable="{clickable}" '
        f'selected="{selected}" focused="false" checked="false" '
        f'scrollable="{scrollable}" visible-to-user="true" bounds="{bounds}" />'
    )


def hierarchy(fourth="Me", selected="Shop", extra="", scroll=True):
    scroll_node = node("content", "[0,100][1080,2200]", clickable="false",
                       scrollable="true") if scroll else ""
    return ET.fromstring(
        '<hierarchy>'
        + node("Home", "[0,2100][180,2300]", selected="true" if selected == "Home" else "false")
        + node("Shop", "[180,2100][450,2300]", selected="true" if selected == "Shop" else "false")
        + node("Cart", "[450,2100][720,2300]", selected="true" if selected == "Cart" else "false")
        + node(fourth, "[720,2100][1080,2300]", selected="true" if selected == fourth else "false")
        + scroll_node + extra + '</hierarchy>'
    )


class EmulatorUiaTests(unittest.TestCase):
    def test_guest_has_exactly_four_canonical_tabs(self):
        self.assertEqual([x[0] for x in uia.tab_nodes(hierarchy())],
                         ["Home", "Shop", "Cart", "Me"])

    def test_signed_in_fourth_tab_is_settings(self):
        self.assertEqual([x[0] for x in uia.tab_nodes(hierarchy(fourth="Settings"))],
                         ["Home", "Shop", "Cart", "Settings"])

    def test_unrelated_controls_are_not_invented_as_tabs(self):
        self.assertEqual(len(uia.tab_nodes(hierarchy(extra=node("Orders", "[0,1900][180,2050]")))), 4)

    def test_missing_tab_fails_closed(self):
        root = ET.fromstring(
            '<hierarchy>'
            + node("Home", "[0,2100][180,2300]")
            + node("Shop", "[180,2100][450,2300]")
            + node("Me", "[720,2100][1080,2300]")
            + '</hierarchy>'
        )
        with self.assertRaises(uia.SelectorError):
            uia.tab_nodes(root)

    def test_duplicate_label_at_different_bounds_fails_closed(self):
        root = ET.fromstring('<hierarchy>'
            + node("Shop", "[0,0][100,100]")
            + node("Shop", "[100,0][200,100]")
            + '</hierarchy>')
        with self.assertRaises(uia.SelectorError):
            uia.unique_clickable(root, "Shop")

    def test_duplicate_label_at_identical_bounds_fails_closed(self):
        duplicate_bounds = "[180,2100][450,2300]"
        root = ET.fromstring(
            '<hierarchy>'
            + node("Shop", duplicate_bounds)
            + node("Shop", duplicate_bounds)
            + '</hierarchy>'
        )
        self.assertEqual(len(uia.candidates(root, "Shop")), 2)
        with self.assertRaises(uia.SelectorError):
            uia.unique_clickable(root, "Shop")

    def test_tab_coordinates_come_from_live_bounds(self):
        self.assertEqual(uia.tap_target(hierarchy(), "Shop"), (315, 2200))

    def test_selected_state_is_required(self):
        uia.verify_selected(hierarchy(selected="Shop"), "Shop")
        with self.assertRaises(uia.SelectorError):
            uia.verify_selected(hierarchy(selected="Home"), "Shop")

    def test_swipe_coordinates_come_from_scrollable_bounds(self):
        self.assertEqual(uia.swipe_coordinates(hierarchy()), (540, 1675, 540, 625))

    def test_missing_scrollable_bounds_fail_closed(self):
        with self.assertRaises(uia.SelectorError):
            uia.swipe_coordinates(hierarchy(scroll=False))

    def test_onboarding_uses_live_skip_label_bounds(self):
        root = ET.fromstring('<hierarchy>' + node("Skip", "[800,50][1050,160]") + '</hierarchy>')
        self.assertEqual(uia.onboarding_target(root), "Skip")
        self.assertEqual(uia.tap_target(root, "Skip"), (925, 105))

    def test_completed_onboarding_requires_visible_tabs(self):
        self.assertEqual(uia.onboarding_target(hierarchy()), "NONE")
        with self.assertRaises(uia.SelectorError):
            uia.onboarding_target(ET.fromstring("<hierarchy />"))


if __name__ == "__main__":
    unittest.main()
