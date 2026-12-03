//! Governs discovery and cached MCP calls on the Playwright tool list.

use super::super::{AWAIT_HELP_TOOL_NAME, ClawMcpService, REQUEST_HELP_TOOL_NAME};
use crate::services::agent_settings::HumanHelp;

/// Hides the shared tools when false. Cached waits can still drain.
pub(super) const LIST_EXCEPTIONS: bool = true;
const EXCEPTIONS: [&str; 2] = [REQUEST_HELP_TOOL_NAME, AWAIT_HELP_TOOL_NAME];
#[derive(Clone, Copy)]
enum Exposure {
    Run,
    Exception,
    Retired,
    Internal,
}

const REMOVED_TOOLS: &[(&str, Exposure)] = &[
    ("navigate", Exposure::Internal),
    ("snapshot", Exposure::Internal),
    ("diff", Exposure::Internal),
    ("act", Exposure::Internal),
    ("wait", Exposure::Internal),
    ("read", Exposure::Internal),
    ("grep", Exposure::Internal),
    ("download", Exposure::Internal),
    ("upload", Exposure::Internal),
    ("screenshot", Exposure::Internal),
    ("pdf", Exposure::Internal),
    ("tabs", Exposure::Internal),
    ("windows", Exposure::Internal),
    ("history", Exposure::Internal),
    ("credentials", Exposure::Internal),
    ("evaluate_in_page", Exposure::Internal),
    ("read_output", Exposure::Internal),
    ("tab_groups", Exposure::Internal),
    ("browser_profiles", Exposure::Internal),
    ("browser_target", Exposure::Internal),
    ("payment_cards", Exposure::Internal),
    ("setViewport", Exposure::Internal),
    ("name_session", Exposure::Retired),
    ("save_skill", Exposure::Retired),
    ("mark_skill_run", Exposure::Retired),
    ("run_skill", Exposure::Retired),
    ("solve_captcha", Exposure::Retired),
];

fn exposure(name: &str) -> Exposure {
    if name == "run" {
        Exposure::Run
    } else if EXCEPTIONS.contains(&name) {
        Exposure::Exception
    } else {
        REMOVED_TOOLS
            .iter()
            .find_map(|(removed, exposure)| (*removed == name).then_some(*exposure))
            .unwrap_or(Exposure::Internal)
    }
}

/// Cached exception calls need terminal answers even when the tool is no longer listed.
#[derive(Debug, PartialEq, Eq)]
pub(in crate::api::mcp::service) enum Admission {
    Call,
    Refuse(&'static str),
}

/// One matcher for host-authored desktop prose. Ordinary English and SDK method
/// names remain valid; only references to the retired MCP tools are forbidden.
#[cfg(test)]
pub(in crate::api::mcp::service) fn removed_tool_reference(text: &str) -> Option<&'static str> {
    for &(name, _) in REMOVED_TOOLS {
        if name.contains('_') || name == "setViewport" {
            if text.contains(name) {
                return Some(name);
            }
        } else if text.contains(&format!("`{name}`"))
            || text
                .match_indices(&format!("{name} action="))
                .any(|(index, _)| {
                    index == 0
                        || text[..index]
                            .chars()
                            .next_back()
                            .is_none_or(|ch| !ch.is_alphanumeric() && ch != '_')
                })
        {
            return Some(name);
        }
    }
    ["snapshot and act", "from tabs or navigate", "tabs action="]
        .into_iter()
        .find(|phrase| text.contains(phrase))
}

const REMOVED_MESSAGE: &str =
    "This tool is no longer available over desktop MCP. Use run with Playwright instead.";
const HELP_OFF_MESSAGE: &str = "Human help is turned off in BrowserOS neo settings. Use run to continue only if no human is needed; otherwise stop and tell the user in your chat what you need.";

/// One policy snapshot per request. Listing gates can change while cached callers
/// still need a terminal response from an exception they already started.
pub(in crate::api::mcp::service) struct Surface {
    pub(in crate::api::mcp::service) list_exceptions: bool,
    pub(in crate::api::mcp::service) human_help: HumanHelp,
}

impl Surface {
    pub(in crate::api::mcp::service) fn for_host(host: &ClawMcpService) -> Self {
        Self {
            list_exceptions: LIST_EXCEPTIONS,
            human_help: host.human_help(),
        }
    }

    pub(in crate::api::mcp::service) fn listed(&self, name: &str) -> bool {
        match exposure(name) {
            Exposure::Run => true,
            Exposure::Exception if self.list_exceptions => match name {
                REQUEST_HELP_TOOL_NAME | AWAIT_HELP_TOOL_NAME => self.human_help == HumanHelp::On,
                _ => unreachable!("exception names come from EXCEPTIONS"),
            },
            Exposure::Exception | Exposure::Retired | Exposure::Internal => false,
        }
    }

    pub(in crate::api::mcp::service) fn admission(&self, name: &str) -> Admission {
        match exposure(name) {
            Exposure::Run => Admission::Call,
            Exposure::Exception => match name {
                REQUEST_HELP_TOOL_NAME
                    if !self.list_exceptions || self.human_help == HumanHelp::Off =>
                {
                    Admission::Refuse(HELP_OFF_MESSAGE)
                }
                // Await drains a request opened before help was disabled.
                _ => Admission::Call,
            },
            Exposure::Internal | Exposure::Retired => Admission::Refuse(REMOVED_MESSAGE),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wording_matcher_distinguishes_tool_references_from_ordinary_words() {
        for &(name, _) in REMOVED_TOOLS {
            assert!(
                removed_tool_reference(&format!("Use `{name}` here")).is_some(),
                "{name}"
            );
            assert!(
                removed_tool_reference(&format!("Use {name} action=list")).is_some(),
                "{name}"
            );
            if name.contains('_') || name == "setViewport" {
                assert!(
                    removed_tool_reference(&format!("Use {name} here")).is_some(),
                    "{name}"
                );
            } else {
                assert_eq!(
                    removed_tool_reference(&format!("You can {name} the page")),
                    None,
                    "{name}"
                );
            }
        }
        for phrase in ["snapshot and act", "from tabs or navigate", "tabs action="] {
            assert!(removed_tool_reference(phrase).is_some());
        }
        assert_eq!(
            removed_tool_reference(
                "Use page.screenshot() and page.ariaSnapshot() to inspect tabs."
            ),
            None
        );
    }

    #[test]
    fn exception_switch_controls_listing_and_cached_calls() {
        let names = [
            "run",
            REQUEST_HELP_TOOL_NAME,
            AWAIT_HELP_TOOL_NAME,
            "snapshot",
        ];
        for exceptions in [false, true] {
            let surface = Surface {
                list_exceptions: exceptions,
                human_help: HumanHelp::On,
            };
            let listed = names
                .into_iter()
                .filter(|name| surface.listed(name))
                .collect::<Vec<_>>();
            let mut expected = vec!["run"];
            if exceptions {
                expected.extend([REQUEST_HELP_TOOL_NAME, AWAIT_HELP_TOOL_NAME]);
            }
            assert_eq!(listed, expected);
            assert!(
                matches!(surface.admission("snapshot"), Admission::Refuse(message) if message.contains("run"))
            );
            assert_eq!(surface.admission(AWAIT_HELP_TOOL_NAME), Admission::Call);
            assert_eq!(
                surface.admission(REQUEST_HELP_TOOL_NAME),
                if exceptions {
                    Admission::Call
                } else {
                    Admission::Refuse(HELP_OFF_MESSAGE)
                }
            );
        }
    }
}
