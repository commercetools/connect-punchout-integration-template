# Punchout powered by commercetools

A cXML punchout implementation powered by commercetools

### prerequisites
- Have the [deno](https://deno.com/) runtime installed on your machine. The application is using deno for the POC, but can also be deployed on node, with a small ammount of rework
- Have [ngrok](https://ngrok.com/download) installed on your machine. ngrok is used to make the application available on the internet while running it on your own machine
- Have the commercetools api client details in a ```.env``` file on in the root of the project. Expected variable names are: ```
CTP_PROJECT_KEY=[your project key]
CTP_CLIENT_SECRET=[your client secret]
CTP_CLIENT_ID=[your client id]
CTP_AUTH_URL=[the auth url]
CTP_API_URL=[the api url]
CTP_SCOPES=[the scopes]```

## How to use
- Pull this repository from github
- Run with: `deno task dev`
- Run ngrok with: `ngrok http 8080`
- Visit the application homepage, using the public address exposed by ngrok

### performing a punchout setup request
- The homepage of the appliciation contains some details on how to test the application. First thing is to be able to perform a punchout request. This can be achieved by using the [cXML tester application](https://punchoutcommerce.com/tools/cxml-punchout-tester). This online application allows you to initiate a PunchoutSetupQequest:
  ![cXML Tester](./docs/cXMLTester.png)
  Fill in the details by copying them from the home page.
  The users are setup in the following way:


username | password | customerGroup | store   | productSelection 
-------- | -------- | -------- | ---- | ----
nora.delgado@yinstall.com  | passs@word1  | punchout-users | * | *
fleur_verbeek@yahoo.com  | passs@word1  | punchout-users | group-a | group-a
fern_connelly@gmail.com  | passs@word1  | punchout-users | group-b | group-b

Before hitting submit on the cXML tester, make sure you tick the **no frame** checkbox under advanced. Modern browsers no longer support this particular usage of iframes anymore, see: https://punchoutcommerce.com/blog/chrome-80-punchout/

When you submit the request, the webserver will do the following validations:
- check if the request XML is valid. It will throw an error when the incoming XML cannot be parsed. This method should be extending with an XML validator against the cXML schema.
- check if the user credentials passed in **SharedIdentity** and **SharedSecret** can be used to login to commercetools. This POC uses commercetools users for authentication, but can be extended to use any type of IAM solution. If the user cannot login, and error is thrown.
- check if the user is allowd to perform a punchoutrequest. This is checked to see if the user is a member of a specific customer  group for this POC. The id of the customergroup is configured in the [./config.json](./config.json) file with the `needsCustomerGroupID` variable. If the user is not a member, an error is thrown.

When all checks pass, the application returns a `PunchOutSetupResponse` to the buying application:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE cXML SYSTEM "http://xml.cXML.org/schemas/cXML/1.2.040/cXML.dtd">
<cXML payloadID="1761120870323.4084@localhost:8080" timestamp="2025-10-22T08:14:30.324+02:00">
   <Response>
      <Status code="200" text="OK"/>
      <PunchOutSetupResponse>
         <StartPage>
            <URL>http://localhost:8080/catalog?sid=007d52de-8110-4923-8d24-117ec30f1106</URL>
         </StartPage>
      </PunchOutSetupResponse>
   </Response>
</cXML>
```

This will trigger the buying application to open a new browsing window to show the catalog:

![cXML Tester](./docs/catalog.png)


## full flow diagram of the punchout

For a full overview of the punchout flow: [flow](./docs/Punchout.md)