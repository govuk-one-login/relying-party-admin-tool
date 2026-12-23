Feature: Client - edit claims page

  Scenario: Client - edit claims page loads with expected layout
    Given I go to the "client - edit claims" page
    And the page has finished loading
    And the page meets our accessibility standards
    And the page title is "Edit claims - Admin Tool"
    And the header shows
    And the navigation bar shows
    And the footer shows
    Then the page has the heading: "Select your claims"
    And the page contains the text: "Select all that apply"

  Scenario: Client - edit claims page validates the claims
    Given I go to the "client" page
    And the page has finished loading
    And the field: "claims" has the value: "Not set"
    And I click the change button for: "claims" in the "Identity fields" section on the "client" page
    Then I am taken to the "client - edit claims" page
    And the page has finished loading
    And I check the checkbox: "https://vocab.account.gov.uk/v1/coreIdentityJWT"
    And I click the "Continue" button
    Then I am taken to the "client" page
    And the field: "claims" has the value: "https://vocab.account.gov.uk/v1/coreIdentityJWT"
