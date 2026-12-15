Feature: Go live page

  Scenario: Go live page loads with expected layout
    Given I go to the "go live" page
    And the page has finished loading
    Then the page meets our accessibility standards
    And the page title is "Go live - Service 1 - Admin Tool"
    And the header shows
    And the navigation bar shows
    And the footer shows
    And the page contains the breadcrumbs: "Your services, Service 1"
    And the page has the heading: "Go live with GOV.UK One Login"
    Then the page contains the link to register your interest

  Scenario: Go live page side navigation
    Given I go to the "go live" page
    And the page has finished loading
    And the side navigation shows with correct urls and "Go live" selected
